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

### Active Models
<!-- CERASAI_MODELS_START -->
| Model ID | Maker | Input / 1M | Cached Input / 1M | Output / 1M |
| --- | --- | ---: | ---: | ---: |
| `zai-org/GLM-5.3-Flash` | Z.ai | $0.15 | $0.03 | $0.50 |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017` | DeepSeek | $0.30 | $0.006 | $1.20 |
| `zai-org/GLM-5.3` | Z.ai | $1.40 | $0.26 | $4.40 |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017-Fast` | DeepSeek | $0.33 | $0.0066 | $1.32 |
| `zai-org/GLM-5.3-Fast` | Z.ai | $1.54 | $0.286 | $4.84 |
| `zai-org/GLM-5.3-Flash-Fast` | Z.ai | $0.165 | $0.033 | $0.55 |
| `moonshotai/Kimi-K3.1-Pro` | Moonshot AI | $6.00 | $0.30 | $30.00 |

_Auto-synced from [`GET https://api.cerasai.cloud/v1/models`](https://api.cerasai.cloud/v1/models)._
<!-- CERASAI_MODELS_END -->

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
