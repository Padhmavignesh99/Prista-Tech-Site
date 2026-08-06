# Native push gateway setup

The API stores Android/iOS push tokens encrypted with ASP.NET Core Data Protection and sends eligible chat notifications to a configurable HTTPS gateway. Muted, blocked, silent, `none`, priority-only and hidden-preview preferences are enforced before dispatch.

## API configuration

```json
"WorkspacePushGateway": {
  "Enabled": true,
  "BaseUrl": "https://push-gateway.example.com/v1/notifications:send-batch",
  "ApiKey": "replace-from-secret-store"
}
```

Keep the API key in a production secret store or environment variable (`WorkspacePushGateway__ApiKey`), not source control. Persist the ASP.NET Core Data Protection key ring across deployments so registered tokens remain decryptable.

The gateway receives an authenticated `POST` with this shape:

```json
{
  "notifications": [
    {
      "token": "provider-device-token",
      "platform": "android",
      "title": "New message in Engineering",
      "body": "Alex: Status update",
      "actionUrl": "/chat?groupId=42",
      "groupId": 42,
      "messageId": 9001
    }
  ]
}
```

The gateway is responsible for Firebase Cloud Messaging HTTP v1 on Android and APNs on iOS. Return any 2xx status after accepting the batch. API message delivery continues if the push provider is unavailable.

## Native credentials

- Android: place the deployment Firebase `google-services.json` in `Angular/iot-ecommerce/android/app/`.
- iOS: enable Push Notifications and Background Modes/Remote notifications in Xcode, then configure the APNs key or certificate in the provider gateway.
- Users grant notification permission from the chat notification settings. The resulting token is bound to the authenticated revocable session; remote logout disables its registrations.
