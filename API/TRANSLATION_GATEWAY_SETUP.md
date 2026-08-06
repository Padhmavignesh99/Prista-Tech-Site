# Workspace live translation gateway

The API sends authenticated requests to a provider adapter at `POST v1/translate`.

Configure `WorkspaceTranslationGateway` through appsettings or environment variables:

```json
{
  "WorkspaceTranslationGateway": {
    "BaseUrl": "https://translation-adapter.example.com/",
    "ApiKey": "replace-with-a-server-side-secret",
    "Enabled": true
  }
}
```

The adapter receives:

```json
{ "text": "Good morning", "sourceLanguage": "en-US", "targetLanguage": "fr" }
```

It must return:

```json
{ "translatedText": "Bonjour", "detectedLanguage": "en" }
```

Keep the provider credential on the API server. The browser only calls the authenticated PristaTech endpoint and never receives the provider key. When the gateway is disabled, realtime captions continue to work and the translation control explains that administrator configuration is required.
