# Workspace AI image gateway

Configure `WorkspaceImageGenerationGateway` through environment variables or production secrets. Do not commit provider keys.

The gateway calls `POST {BaseUrl}/v1/images/generations` with a bearer token and this JSON body:

```json
{ "prompt": "A product launch illustration", "size": "1024x1024" }
```

The provider must return JSON containing `imageBase64`, plus optional `mimeType` (`image/png`, `image/jpeg`, or `image/webp`) and `fileName`. Generated content is capped at 25 MB, then uploaded through the normal authenticated chat-file endpoint and sent as a standard image message.
