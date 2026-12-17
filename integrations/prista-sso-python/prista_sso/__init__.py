"""Framework-independent Prista identity protocol. App accounts and permissions stay local."""
from __future__ import annotations

from contextlib import closing
from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import ipaddress
import json
import secrets
import sqlite3
import time
from urllib.parse import urlencode, unquote, urlsplit
from uuid import UUID

from cryptography.fernet import Fernet, InvalidToken
import httpx


class SsoError(Exception):
    def __init__(self, code="unauthorized"):
        self.code = code
        super().__init__("Prista sign-in is unavailable." if code == "unavailable" else "Prista sign-in was rejected. Start again from the app.")


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def origin(value: str) -> str:
    try:
        if not isinstance(value, str) or any(ord(c) < 32 or ord(c) == 127 for c in value):
            raise ValueError()
        parsed = urlsplit(value)
        local = parsed.hostname == "localhost"
        if not local:
            try:
                local = ipaddress.ip_address(parsed.hostname or "").is_loopback
            except ValueError:
                pass
        if not parsed.hostname or parsed.username or parsed.password or parsed.path not in {"", "/"} or parsed.query or parsed.fragment:
            raise ValueError()
        if parsed.scheme != "https" and not (parsed.scheme == "http" and local):
            raise ValueError()
        _ = parsed.port
        return value.rstrip("/")
    except (ValueError, TypeError):
        raise SsoError("unavailable") from None


def safe_return_path(value, fallback="/"):
    if not isinstance(value, str) or not value.startswith("/") or len(value) > 2048 or any(ord(c) < 32 or ord(c) == 127 or c == "\\" for c in value):
        return fallback
    path = unquote(value.split("?", 1)[0].split("#", 1)[0])
    if path.startswith("//") or any(c in path for c in ("%", "\\")) or any(ord(c) < 32 or ord(c) == 127 for c in path):
        return fallback
    if any(part in {".", ".."} for part in path.split("/")) or path.lower().split("/")[1:2] in (["prista"], ["auth"]):
        return fallback
    return value


@dataclass(frozen=True)
class Settings:
    app_id: int
    issuer: str
    api_origin: str
    frontend_origin: str
    connector_secret: str

    def validate(self):
        if type(self.app_id) is not int or not 0 < self.app_id <= 2**31 - 1 or not self.issuer.strip() or len(self.issuer) > 200:
            raise SsoError("unavailable")
        if not 32 <= len(self.connector_secret) <= 512 or any(ord(c) < 32 or ord(c) == 127 for c in self.connector_secret):
            raise SsoError("unavailable")
        origin(self.api_origin)
        origin(self.frontend_origin)


def _integer(value, maximum=2**31 - 1):
    return type(value) is int and 0 < value <= maximum


@dataclass(frozen=True)
class Identity:
    issuer: str
    subject: int
    tenant_id: int
    app_id: int
    group_id: int | None
    context_key: str
    email: str
    full_name: str
    execution_id: str
    grant: str

    @classmethod
    def parse(cls, data, settings):
        try:
            context = data["contextKey"]
            group = data.get("groupId")
            if data["issuer"] != settings.issuer or data["softwareAppId"] != settings.app_id or data["purpose"] != "sso":
                raise ValueError()
            if not _integer(data["userId"], 2**63 - 1) or not _integer(data["tenantId"]) or not isinstance(context, str) or len(context) > 120:
                raise ValueError()
            if group is None:
                if context != f'personal:{data["tenantId"]}:{data["userId"]}':
                    raise ValueError()
            else:
                parts = context.split(":")
                if not _integer(group) or len(parts) != 3 or parts[0] != "group" or not parts[1].isdecimal() or not _integer(int(parts[1])) or parts[2] != str(group):
                    raise ValueError()
            if not UUID(data["executionId"]).int:
                raise ValueError()
            if not isinstance(data["email"], str) or not data["email"].strip() or len(data["email"]) > 256 or not isinstance(data["fullName"], str) or len(data["fullName"]) > 200:
                raise ValueError()
            if not isinstance(data["sessionGrant"], str) or not 0 < len(data["sessionGrant"]) <= 8192:
                raise ValueError()
            return cls(settings.issuer, data["userId"], data["tenantId"], settings.app_id, group, context, data["email"], data["fullName"], data["executionId"], data["sessionGrant"])
        except (KeyError, ValueError, TypeError, AttributeError):
            raise SsoError() from None

    def wire(self):
        return {"issuer": self.issuer, "userId": self.subject, "tenantId": self.tenant_id, "softwareAppId": self.app_id,
                "groupId": self.group_id, "contextKey": self.context_key, "email": self.email, "fullName": self.full_name,
                "executionId": self.execution_id, "purpose": "sso", "sessionGrant": self.grant}


class Client:
    def __init__(self, settings: Settings, clock=time.time):
        settings.validate()
        self.settings = settings
        self.clock = clock

    def _post(self, path, payload):
        """Do not log request bodies, connector headers, response bodies or exception details."""
        url = origin(self.settings.api_origin) + f"/api/software-app-connections/{self.settings.app_id}/" + path
        try:
            with httpx.Client(timeout=15, follow_redirects=False) as client:
                with client.stream("POST", url, headers={"X-Prista-Connector-Key": self.settings.connector_secret, "Accept": "application/json"}, json=payload) as response:
                    if not response.is_success:
                        raise SsoError("unauthorized" if response.status_code in {400, 401, 403, 404} else "unavailable")
                    body = bytearray()
                    for chunk in response.iter_bytes():
                        body.extend(chunk)
                        if len(body) > 16384:
                            raise SsoError("unavailable")
                    data = json.loads(body)
                    if not isinstance(data, dict):
                        raise SsoError()
                    return data
        except (httpx.HTTPError, OSError, ValueError):
            raise SsoError("unavailable") from None

    def consume(self, ticket, verifier=None):
        if not isinstance(ticket, str) or len(ticket) != 64 or any(c not in "0123456789abcdefABCDEF" for c in ticket):
            raise SsoError()
        return Identity.parse(self._post("tickets/consume", {"ticket": ticket, "purpose": "sso", "codeVerifier": verifier}), self.settings)

    def validate(self, identity: Identity):
        if identity.app_id != self.settings.app_id or identity.issuer != self.settings.issuer:
            return False
        try:
            data = self._post("sessions/validate", {"grant": identity.grant})
            expected = identity.wire()
            if any(data.get(key) != expected[key] for key in ("issuer", "userId", "tenantId", "softwareAppId", "groupId", "contextKey")):
                return False
            expires = datetime.fromisoformat(data["expiresAt"].replace("Z", "+00:00"))
            return expires.tzinfo is not None and expires.astimezone(timezone.utc).timestamp() > self.clock()
        except (SsoError, ValueError, KeyError, TypeError, AttributeError):
            return False


class Transactions:
    """Persistent, app/browser-bound SQLite transactions; verifiers never reach JavaScript."""
    def __init__(self, connection, settings: Settings, key: str, clock=time.time):
        self.connection = connection
        self.settings = settings
        self.clock = clock
        try:
            self.cipher = Fernet(key.encode())
        except (ValueError, TypeError, AttributeError):
            raise SsoError("unavailable") from None

    def init(self):
        with closing(self.connection()) as db, db:
            db.execute("""CREATE TABLE IF NOT EXISTS prista_sso_transactions (
                app_id INTEGER NOT NULL, state_hash TEXT NOT NULL, browser_hash TEXT NOT NULL,
                payload_enc TEXT NOT NULL, expires_at REAL NOT NULL, consumed_at REAL,
                PRIMARY KEY(app_id, state_hash))""")
            db.execute("CREATE INDEX IF NOT EXISTS ix_prista_sso_transaction_expiry ON prista_sso_transactions(expires_at)")

    def start(self, return_path=None):
        self.settings.validate()
        state, browser, verifier = (secrets.token_urlsafe(32) for _ in range(3))
        payload = {"purpose": "prista-sso-transaction-v1", "appId": self.settings.app_id, "issuer": self.settings.issuer,
                   "verifier": verifier, "returnUrl": safe_return_path(return_path)}
        encrypted = self.cipher.encrypt(json.dumps(payload).encode()).decode()
        with closing(self.connection()) as db, db:
            db.execute("DELETE FROM prista_sso_transactions WHERE expires_at <= ?", (self.clock(),))
            db.execute("INSERT INTO prista_sso_transactions VALUES (?, ?, ?, ?, ?, NULL)",
                       (self.settings.app_id, digest(state), digest(browser), encrypted, self.clock() + 300))
        import base64
        challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
        destination = origin(self.settings.frontend_origin) + "/sso/authorize?" + urlencode({"appId": self.settings.app_id, "state": state, "codeChallenge": challenge})
        return {"destination": destination, "browser": browser}

    def complete(self, state, browser):
        if not isinstance(state, str) or len(state) != 43 or not isinstance(browser, str) or len(browser) != 43:
            raise SsoError()
        with closing(self.connection()) as db, db:
            updated = db.execute("""UPDATE prista_sso_transactions SET consumed_at = ?
                WHERE app_id = ? AND state_hash = ? AND browser_hash = ? AND consumed_at IS NULL AND expires_at > ?""",
                (self.clock(), self.settings.app_id, digest(state), digest(browser), self.clock()))
            if updated.rowcount != 1:
                raise SsoError()
            encrypted = db.execute("SELECT payload_enc FROM prista_sso_transactions WHERE app_id = ? AND state_hash = ?",
                                   (self.settings.app_id, digest(state))).fetchone()[0]
        try:
            payload = json.loads(self.cipher.decrypt(encrypted.encode()))
            if payload["purpose"] != "prista-sso-transaction-v1" or payload["appId"] != self.settings.app_id or payload["issuer"] != self.settings.issuer:
                raise ValueError()
            return payload["verifier"], safe_return_path(payload["returnUrl"])
        except (InvalidToken, ValueError, KeyError, TypeError):
            raise SsoError() from None
