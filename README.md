# CerasAI Quickstart (Node.js)

Lightweight, zero-dependency Node.js 20+ starter kit for calling the [CerasAI Inference API](https://docs.cerasai.com) (`https://api.cerasai.cloud/v1`).

---

## English

### Features
- OpenAI-compatible Chat Completions (`POST /v1/chat/completions`)
- SSE streaming with `stream_options.include_usage` and `reasoning_content`
- Anthropic-compatible Messages (`POST /v1/messages`)
- Public live model discovery (`GET /v1/models`)
- Automatic retry on `429`, `502`, and `503` honoring `Retry-After` and capturing `x-request-id`

### Quickstart
1. Create an API key on [console.cerasai.cloud/keys](https://console.cerasai.cloud/keys).
2. Export your key:
   ```bash
   export CERASAI_API_KEY="sk-ceras-your-api-key"
   ```
3. Run an example:
   ```bash
   npm run example:chat
   npm run example:stream
   npm run example:messages
   npm run example:tools
   ```

### Active Models (Standard Mode)
- `zai-org/GLM-5.3-Flash`
- `deepseek-ai/DeepSeek-V4.1-Flash-1017`
- `zai-org/GLM-5.3`
- `Qwen/Qwen3.8-27B`
- `nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B`
- `moonshotai/Kimi-K3.1-Pro`

### Run Tests
```bash
npm test
```

---

## Bahasa Indonesia

Starter kit Node.js 20+ ringan tanpa dependensi eksternal untuk memanggil [API Inferensi CerasAI](https://docs.cerasai.com/id) (`https://api.cerasai.cloud/v1`).

### Fitur
- Chat Completions kompatibel OpenAI (`POST /v1/chat/completions`)
- Streaming SSE dengan `stream_options.include_usage` dan `reasoning_content`
- Messages kompatibel Anthropic (`POST /v1/messages`)
- Penemuan model live publik (`GET /v1/models`)
- Percobaan ulang otomatis pada `429`, `502`, dan `503` dengan mematuhi `Retry-After` serta mencatat `x-request-id`

### Mulai Cepat
1. Buat API key di [console.cerasai.cloud/keys](https://console.cerasai.cloud/keys).
2. Ekspor API key Anda:
   ```bash
   export CERASAI_API_KEY="sk-ceras-api-key-anda"
   ```
3. Jalankan pengujian atau contoh:
   ```bash
   npm test
   npm run example:chat
   ```

## License
MIT — see [LICENSE](./LICENSE).
