# Workspace meeting gateway

Phone dial-in and public live streaming require a carrier/media gateway that can bridge a PristaTech meeting to PSTN and YouTube/Facebook. The application keeps provider credentials on the API server and uses a small vendor-neutral HTTP contract.

Configure secrets in `API/appsettings.Local.json` (do not commit that file):

```json
{
  "WorkspaceMeetingGateway": {
    "BaseUrl": "https://meeting-gateway.example.com/",
    "ApiKey": "replace-with-a-secret-bearer-token",
    "PublicAppBaseUrl": "https://app.example.com/",
    "DialInEnabled": true,
    "LiveStreamingEnabled": true
  }
}
```

Every gateway request includes `Authorization: Bearer <ApiKey>` and JSON content.

## Dial-in

`POST /v1/conferences/dial-in`

Request fields: `sessionId`, `groupId`, `meetingName`, `accessCode`, and `meetingJoinUrl`.

Response:

```json
{
  "phoneNumber": "+1 555 010 0200",
  "accessCode": "123456",
  "providerConferenceId": "provider-conference-id"
}
```

The adapter must route the number/access code to the media room identified by `sessionId` and return caller audio to that room.

## Live streaming

`POST /v1/broadcasts`

Request fields: `sessionId`, `groupId`, `meetingName`, `platform` (`youtube` or `facebook`), optional `destinationId`, and `meetingJoinUrl`.

Response:

```json
{
  "providerBroadcastId": "provider-broadcast-id",
  "playbackUrl": "https://www.youtube.com/watch?v=example",
  "status": "live"
}
```

The adapter must subscribe to/mix the meeting media for `sessionId` and publish it using the destination authorization held by the adapter. Raw stream keys must never be returned to the browser or stored in PristaTech.

`DELETE /v1/broadcasts/{providerBroadcastId}` must stop and finalize the broadcast. PristaTech calls it when a host stops streaming, the final participant leaves, or an old active meeting is recovered after restart.

When the gateway is disabled or incomplete, the API reports both features as unavailable and the host controls remain disabled.
