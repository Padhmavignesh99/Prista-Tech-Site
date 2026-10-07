# Chat Brain OpenAI setup

Chat Brain is disabled by default. Configure it through deployment secrets or environment variables; never commit an API key.

When the API runs in the `Development` environment without a provider key, it uses a clearly identified local fallback so the New Chat, prompt, streaming, persistence, and retry experience can be tested end to end. The fallback does not claim current web knowledge. Non-development environments never use it and require the configuration below.

```text
ChatBrainGateway__Enabled=true
ChatBrainGateway__ApiKey=<OpenAI API key>
ChatBrainGateway__BaseUrl=https://api.openai.com/v1
ChatBrainGateway__DefaultModel=gpt-5-mini
ChatBrainGateway__AllowedModels__0=gpt-5-mini
```

Configure the parallel capability arrays when adding models. A model is offered only when it is present in `AllowedModels`; web search, file inputs, image inputs, and image generation are enabled only when that exact ID also appears in the relevant capability array.

The application calls the OpenAI Responses API with `store: false`. Chat Brain thread history remains in the application database and private attachments are stored under `API/App_Data/chat-brain`.
