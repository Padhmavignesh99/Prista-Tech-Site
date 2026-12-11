# Google Sheets tasks in Chat Brain

Chat Brain uses the Prista MCP server to discover licensed apps, inspect action inputs, execute actions, and retrieve saved execution results. My Apps shows account authorization separately from the connection to the MCP server.

Google Sheets supports `find_spreadsheets`, `read_sheet`, and `append_rows`. Maintenance supports `ensure_account` and, with its deployed SSO integration enabled, client record listing, reading, creation, updates and deletion with read-back verification. See [purchased-app-task-execution.md](purchased-app-task-execution.md) for action schemas and coverage. Other licensed apps appear in discovery with `connector_not_configured` until an app-specific connector exists; a launch URL alone does not provide task access.

## Assigned task flow

The workflow is **Chat Brain task → DeepSeek Harness agent → authenticated Prista MCP tools → app execution and verification → answer in the Harness conversation**. Harness manages the conversation and agent loop; the MCP connector performs the app operations.

For a Sheets task like the reference workflow:

1. The user assigns the task in Chat Brain, including the file name, tab and requested change.
2. Harness calls `list_purchased_apps` to identify the licensed app and its connection status, then `inspect_app_action` for each required action's inputs.
3. It executes `find_spreadsheets` and `read_sheet` to resolve the file and read existing headers and rows.
4. It executes `append_rows` using a fresh execution UUID. The connector appends the rows and reads Google's returned range back to verify the values.
5. Harness reports the actual status, rows added and updated range from the tool result. It can recover a saved receipt with `get_app_execution` and the original UUID.

Only a `completed` result supports a completion claim. If authorization is needed, the answer includes the connection link. If the write is `indeterminate`, the answer explains that verification is incomplete and the write must not be repeated automatically. A connection check or a proposed plan alone does not finish the assigned task.

The integration tests `Harness_assigned_sheet_task_returns_verified_output_through_MCP` and `Harness_assigned_sheet_task_reports_indeterminate_without_repeating_write` exercise this path with the installed official Harness runtime, the real authenticated MCP endpoint and a simulated Google service. A deterministic model drives tool calls and echoes the resulting receipt; these tests verify execution and result delivery, not a live model's reasoning quality or a real Google account.

## Configure Google access

1. In a Google Cloud project, enable the **Google Sheets API** and **Google Drive API**. Configure the OAuth consent screen and add your Google account as a test user while the app is in testing.
2. Create an OAuth **Web application** client. Register this exact local redirect URI: `http://localhost:4200/api/software-app-connections/google/callback`. The Angular development proxy forwards `/api` to the API. For deployment, register the equivalent public HTTPS callback and configure `PurchasedApps:FrontendOrigin` to the public frontend origin.
3. Download the client's credentials JSON outside the repository. Run:

   ```powershell
   ./tools/setup-google-sheets-connector.ps1 -CredentialsJsonPath 'C:/private/google-client.json'
   ```

   The script puts credentials in the API project's development user-secret store, without printing them. Supply `-SoftwareAppId <id>` if the catalog app has a different name; otherwise the connector recognizes “Google Sheet” and “Google Sheets”. Supply `-RedirectUri` and `-PristaFrontendOrigin` for a different local address. Production must set `GoogleSheets:ClientId`, `GoogleSheets:ClientSecret`, `GoogleSheets:RedirectUri`, and optionally `GoogleSheets:SoftwareAppId` using the deployment secret store.
4. Restart the API. PostgreSQL startup applies the additive credentials column; SQL Server uses migration `20261121010000_AddAppConnectionCredentials` through the project's normal migration process.
5. Open **My Apps → Google Sheet → Connect Google Sheets**. Sign into the Google account that can edit the spreadsheet and approve access. Google sign-in to PristaTech and buying the app do not grant access to spreadsheet data.
6. Return to Chat Brain. If it has an old tool description, use **Restart**, which preserves saved sessions. Example task:

   > In my purchased Google Sheet app, find the file “Your”, read the “OTT” tab, then append two OTT plans. Choose the values yourself and match its existing columns. Confirm the updated range.

The agent resolves the file by exact name, asks if multiple files match, reads column headers, and submits literal rows. The append runs with `RAW` values and reports completion only after Google's receipt and a matching read-back. A saved UUID prevents the same action from dispatching twice. If a response is lost or verification fails, the status is `indeterminate`; the agent must inspect the sheet and must not automatically repeat the append. When Google confirmed an append range but read-back failed, `get_app_execution` can verify that saved range again and recover completion without resending any write. Reconnect first if Google authorization expired. If the append response itself was lost, or a process crashed before its range was saved, the execution stays indeterminate and requires inspecting the sheet before any new write.

## Credentials and limits

OAuth state uses a single-use, expiring ticket tied to the original login, user, app, and account context, with PKCE. Access and refresh tokens are encrypted using ASP.NET Data Protection in the database and excluded from MCP and browser responses. Persist the Data Protection key ring for production and share it among API instances using the deployment's supported key store; losing the keys requires reconnecting accounts. Disconnecting/revoking app access in Google also requires reconnecting in My Apps.

The connector requests spreadsheet read/write permission and Drive metadata read permission to find existing files by name. Public distribution may require Google OAuth verification. `read_sheet` reads the first 100 rows and columns; each append accepts up to 100 rows and 100 columns, matching the existing header width. This version appends rows to existing tabs; it does not create files/tabs, schedule recurring jobs, or provide arbitrary actions in other apps.

References: [Google OAuth web server flow](https://developers.google.com/identity/protocols/oauth2/web-server), [Drive file search](https://developers.google.com/workspace/drive/api/guides/search-files), [Sheets append API](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/append).
