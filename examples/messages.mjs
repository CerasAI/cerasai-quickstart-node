import { CerasAIClient } from "../src/client.mjs";

const client = new CerasAIClient();
const model = process.env.CERASAI_MODEL || "deepseek-ai/DeepSeek-V4.1-Flash-1017";

const message = await client.createMessage({
  model,
  max_tokens: 256,
  messages: [{ role: "user", content: "Say hello from the Anthropic Messages API schema." }],
});

console.log("x-request-id:", message.requestId);
console.log(message.content);
