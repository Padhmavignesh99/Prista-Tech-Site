# MCP error investigation and acceptance

Investigation date: 2026-12-21. No original failing request, timestamp, deployment
or error payload was supplied, so the user's particular failure cannot yet be
attributed to one of the defects below.

## Concrete findings

| Evidence | Effect | Resolution / remaining dependency |
| --- | --- | --- |
| No listeners on local ports 5200 (Prista) or 5000 (Maintenance) during inspection | Requests to these configured local endpoints cannot connect | Run the configured services for interactive use. Disposable integration-test services use ephemeral ports. This says nothing about a remote deployment's availability. |
| `McpConnectionProbe` omitted `notifications/initialized` and session headers | A stateful or strict MCP server can reject the subsequent tool list | Complete initialization, retain the negotiated protocol and session for subsequent requests. |
| Probe inspected only the first tool page | Required tools on later pages appeared missing | Collect all pages, reject repeated cursors and cap pagination at 100 pages. |
| Probe concatenated every SSE data line and waited for HTTP completion | Notifications/priming events made the JSON invalid; a persistent stream could time out despite having delivered its response | Parse event boundaries, skip empty priming events/notifications, validate the response ID and return when the matching result arrives. Bound response reads. |
| App-tool invocation exceptions escaped into the SDK's generic error response | Chat Brain lost actionable app/execution error details | Return structured MCP tool errors, record them in call activity and log a diagnostic ID without raw response bodies or credentials. |
| One adapter's unauthorized health check escaped the purchased-app inventory | One app could prevent discovery of other licensed apps | Isolate health authorization failures to that app's diagnostic and advertise no actions for that app. |
| Shared-task health version parsing assumed a numeric JSON field | A malformed version could throw rather than report an unsupported contract | Validate the health object and numeric protocol version. |
| Real MCP import returned `An error occurred invoking 'execute_app_action'`; safe stack diagnostics identified `JsonSchemaException` at `SharedTaskAppActions.Execute` before dispatch | JsonSchema.Net 9 defaulted to a newer dialect that rejects the advertised `x-prista-attachment` annotations | Explicitly build shared-contract schemas using Draft 2020-12. The actual upload/import/export/download test now passes. Unknown invocation exceptions also retain structured diagnostics and safe stack logs. |
| Shared-task execution/recovery discarded upstream HTTP status and had no recovery-stage log | An app API 502/503 appeared only as an unconfirmed outcome | Include HTTP status, stage, failure type and original execution UUID in returned diagnostics and logs for every shared-contract app. Preserve uncertain outcomes and never replay writes. |
| Shared-task receipts bypassed the central result sanitizer | Credential/binary fields could enter central receipts and MCP activity | Validate the destination receipt first, then apply the existing recursive sanitizer before central persistence and model delivery; bound receipt messages. |
| A live Word SDK-agent test interpreted an empty MCP resource list as no app data and made no purchased-app calls | The model reported no resources despite a verified, persisted Word document | Use one shared managed workflow persona, require catalog discovery for every app, distinguish resources from app records, and remove app-specific business-action assumptions from the global instructions. The same live-model test passed after this change. |
| The general exception handler mapped `BadHttpRequestException` to HTTP 500 | Malformed/truncated requests were reported as internal server errors; disconnected requests attempted to write an error body | Preserve the original HTTP error status and return a traceable problem only while the client is connected. |
| Coverage manifest contains products without implemented task APIs or live acceptance | Healthy MCP transport cannot execute those products' business operations | Implement/deploy their actual APIs and adapters; provide authorized app connections. See `app-task-coverage.json`. |

These changes retain the existing entitlement-aware adapter registry and dynamic
per-app capability discovery. They add no fabricated business execution and do
not map unsupported products to another product's adapter.

A read-only query of this checkout's configured local database found these active
software products: **1 SPC, 2 Word, 5 Maintance, 6 Google Sheet**. The connection
table contained one connected Maintenance context and two not-connected contexts;
no other product had a saved connection. Development user-secret settings enable
the Maintenance adapter and SSO. Google OAuth client settings are absent from
both the checked-in defaults and that development secret store. These findings
describe the local checkout only; production configuration was not inspected.

| Local catalog product | Live acceptance status / concrete dependency |
| --- | --- |
| 1 SPC | No configured task connector or verified destination API contract. The actual service origin, authorization flow and task API/source are required. |
| 2 Word | The actual backend now implements Prista sign-in, isolated personal/group workspaces and seven shared-contract document actions, including real DOCX import/export. Real MCP/API/browser-API/database acceptance and a live-model Harness task passed. A unique local connector profile is installed. MCP file transfer, authenticated download and ownership checks passed; production deployment acceptance remains open. |
| 5 Maintance | Actual API client CRUD passed in a disposable database. The real-model Chat Brain web gateway acceptance also passed, including real API execution and status delivery. Other requested business capabilities and production deployment acceptance remain open. |
| 6 Google Sheet | Existing Sheets adapter is implemented; Google OAuth client configuration and an authorized test account/sheet are missing locally. Provider simulations are regression tests only. |

Environment-variable checks alone initially missed the configured model
credentials. A subsequent inspection found credential references in Harness's
private `.credentials.yaml` store. The existing configured profile was then used
successfully for real-model acceptance without exposing its credentials.
The additional `D:/AI/mcp-server-demo-master` project is an educational mock server,
not a source of purchased-app API integrations, and was not connected to this app.

## Error contract

The connection probe reports its failing MCP method, HTTP status or numeric
JSON-RPC code where available, and a diagnostic ID also present in server logs.
HTTP 401 is `reauth_required`; HTTP 403 is `access_denied`, rather than incorrectly
claiming the login expired. Cancellation requested by the caller propagates.

Purchased-app invocation errors contain `status`, `reasonCode`, `message`,
`diagnosticId`, `tool`, `softwareAppId`, `actionName`, `executionId` and
`httpStatus` when known. Codes include `access_denied`, `invalid_input`,
`configuration_error`, `destination_api_error`, `destination_timeout` and
`invalid_destination_response` and `unexpected_app_error`. SDK argument-binding errors that occur before
the tool method runs retain the SDK's validation response.

An unexpected execution error can follow a dispatched write. Its status remains
`indeterminate`, with recovery instructions; it does not claim the destination
rolled back. Recover the original UUID using `get_app_execution`. No automatic
write retry is added. Adapter-produced failed receipts also set MCP `isError`.
Raw remote exception messages, session IDs, bearer tokens and response bodies
are excluded from these diagnostics. Existing validated business receipts retain
their bounded application-specific details.

## Acceptance criteria

All criteria are required before claiming the original all-app goal complete.

1. **Incident reproduced:** capture the affected deployment, time, signed-in test
   account/workspace, app ID, tool/action, sanitized request, HTTP/JSON-RPC error,
   and correlation/execution ID. Reproduce the original operation and demonstrate
   that its precise failure no longer occurs.
2. **Transport:** initialize with the supported negotiated protocol, send the
   initialized notification, retain any session header, and discover all tool
   pages. JSON and SSE responses must work; priming events and notifications must
   not produce parse errors. Wrong IDs, malformed replies and protocol errors
   must never mark the connection ready.
3. **Authentication and authorization:** missing/expired/revoked credentials fail;
   unauthorized accounts cannot inspect or execute unlicensed app operations.
   Individual/group workspaces and destination permissions remain enforced.
   One app's failure must leave unrelated apps discoverable and usable.
4. **Actual catalog coverage:** export the deployment's current software catalog
   and the authorized test account's `list_purchased_apps` inventory. Reconcile
   every product/context with `docs/app-task-coverage.json`; review its supported
   operation inventory. Every purchased connected app must expose actual
   executable tools through its own API integration. A launch URL, SSO-only
   connection or reference/sample destination does not pass.
5. **Dynamic selection:** assign representative tasks involving at least two
   purchased apps through Chat Brain. The configured model must choose the
   appropriate licensed contexts/actions from discovery and inspect their
   schemas before executing. No app ID/tool fallback may be hardcoded into the
   central router or model task.
6. **Real execution and verification:** for every app and reviewed operation,
   execute through Chat Brain -> MCP -> destination API. Independently read the
   destination's persisted state and match returned record IDs/values. Record
   app/context, deployment, timestamp, execution UUID, actual API status and
   verification evidence. Use authorized test records and clean them up.
7. **Recovery and errors:** exercise offline API, rejected permission, invalid
   schema, missing tool, API 4xx/5xx and interrupted response. Confirm actionable
   diagnostics in Chat Brain and matching logs. Reusing the same execution UUID
   must not duplicate a write. Lost write confirmation must stay indeterminate
   until receipt/read-back verification succeeds.
8. **Result delivery:** the final Chat Brain response and App execution status
   must reflect each operation's durable receipt. A finished model response,
   HTTP 200 or connected badge alone cannot count as task completion.
9. **Coverage gate:** run the existing coverage audit against real deployment
   exports. Every app/context and operation needs live acceptance evidence:

   ```powershell
   node tools/audit-app-task-coverage.mjs --manifest docs/app-task-coverage.json --catalog catalog.json --inventory inventory.json
   ```

## Verification evidence

- The initial probe/authentication regression run passed 14 checks.
- The existing live Maintenance integration test passed against the actual
  destination API and migrations in a new disposable PostgreSQL database. It
  executed client create/list/read/update/delete through the installed Harness
  MCP client and independently checked destination persistence. Its deterministic
  model driver tests execution wiring; it does not prove live-model task selection
  or the browser workflow.
- Thirty focused checks passed for protocol handling, structured app errors,
  discovery isolation, configuration gaps and malformed HTTP handling.
- Thirteen subsequent integration checks passed, including bearer/session
  authorization, client/department permission denials, three independent
  shared-contract destinations, Sheets refresh/recovery regressions and another
  successful real Maintenance CRUD run. Sheets provider responses in these
  regressions are simulated; they do not satisfy live Sheets acceptance.
- An earlier broader run passed 114 checks and skipped five opt-in gates. It
  found two pre-existing malformed-request failures and the department test's
  old expectation that a failed business receipt had MCP `isError=false`.
  Those three cases passed in the focused/subsequent reruns after the fixes.
  The entire broad suite was not repeated after these final changes.
- The final 15 probe/health checks passed, including authorization rejection
  despite a previously connected app record. The three coverage-audit unit tests
  passed, and `git diff --check` reported no whitespace errors.
- Seven subsequent shared-contract checks passed for health-status isolation,
  HTTP execution/recovery diagnostics, sanitized central receipt/activity storage,
  three independent destinations and concurrent recovery. Failure injection and
  reference destinations verify common infrastructure, not live SPC/Word/Sheets
  acceptance. The coverage manifest now uses all four observed local product IDs.
- Eleven shared-contract/Harness regression checks then passed after replacing
  the multi-destination fixture's probe-and-rebind port selection with direct
  server port allocation. The prior fixture had produced a socket-access failure.
- The actual Word FastAPI backend passed end-to-end MCP CRUD, real browser API
  access, independent SQLite read-back, DOCX export, personal/group isolation,
  UUID replay, browser-bound sign-in and revoked-session denial. Its 14 Python
  checks and Angular production build passed. No Word API response was mocked.
- The same actual Word test passed with the installed Harness and the configured
  live model: the model selected Word from discovery, inspected and executed its
  document-list action, and returned the persisted document. The test also
  checked its receipt in the Chat Brain execution-status API.
- `Chat_Brain_web_gateway_executes_real_Maintenance_read_and_displays_receipts`
  passed with the configured live model, actual destination API and independent
  PostgreSQL verification. This is the real web RPC/WebSocket task path.
- Word's development registration was installed at connector index 1. Repeated
  setup preserved its connector/encryption keys and the other app mappings.
  Its private profile is outside both repositories under the current user's
  LocalAppData; no credentials were added to source files. Restart services to
  apply the registration. Word source changes are in its separate checkout.
- The final three real-model acceptance runs all passed: Word/Harness, actual
  Maintenance client CRUD, and the real Chat Brain web gateway flow. Subsequent
  status checks retain app/workspace identity and do not expose current group
  names after membership ends. The Chat Brain frontend's eight focused checks
  and both Angular production builds passed.
- A failed recovery lookup no longer hides a completed durable operation in
  the status panel. Matching recovered receipts are deduplicated. App and
  workspace labels now distinguish identical action names across integrations.
- The actual Word MCP file-transfer gate passed: real Chat Brain upload,
  owned-reference multipart dispatch, DOCX import into the normal document API,
  independently verified export bytes and authenticated downloads. Foreign
  attachments, malformed DOCX files and revoked download sessions are rejected.
  Lost export receipts recover the previously committed artifact with no second
  export; UUID replay creates no second imported document.
- With `PRISTA_WORD_MULTI_APP=1`, one live-model task through the real Chat Brain
  web RPC/WebSocket gateway passed against both actual Word and Maintenance
  APIs concurrently. New completed receipts contained each app's requested
  records, and independent SQLite/PostgreSQL checks confirmed persisted data.
  Five structured error cases also passed, including an unexpected exception.
  This proves local two-app routing; it does not establish SPC or Sheets access.
- The final shared-protocol/app regression run passed **125**, failed **0** and
  skipped **6** opt-in deployment/desktop checks. Separately, the configured
  two-real-app live-model run and five diagnostic cases passed, Word's **14**
  backend checks passed, and the **3** catalog-coverage gate checks passed.

All-app live acceptance is still outstanding. Google OAuth and real authorized
test sheets are required for Sheets acceptance. SPC still lacks an identified
destination API/source/authorization contract, while production deployment acceptance remains outstanding. Other unmapped manifest products
must be reconciled if present in the target deployment's purchased catalog.
Their integration gaps must not be relabeled as completed.

To unblock the remaining real catalog apps, SPC needs its controlled backend
origin and API/source plus authorization contract. Sheets needs private API
settings `GoogleSheets:ClientId`, `GoogleSheets:ClientSecret` and
`GoogleSheets:RedirectUri`, followed by user OAuth consent and an authorized test
sheet. Setting a connected flag or supplying another app's credentials cannot
satisfy either dependency. Local development changes also require service
restart; these test results do not assert a production deployment was updated.

Protocol references: [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle)
and [Streamable HTTP transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
