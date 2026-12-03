import { CerasAIClient } from "../src/client.mjs";

const client = new CerasAIClient();
const model = process.env.CERASAI_MODEL || "deepseek-ai/DeepSeek-V4.1-Flash-1017";

const response = await client.createChatCompletion({
  model,
  messages: [{ role: "user", content: "Explain prompt caching in two short sentences." }],
  max_tokens: 256,
});

console.log("x-request-id:", response.requestId);
if (response.choices?.[0]?.message?.reasoning_content) {
  console.log("\n[Reasoning]\n" + response.choices[0].message.reasoning_content);
}
console.log("\n[Answer]\n" + response.choices?.[0]?.message?.content);
console.log("\n[Usage]", response.usage);
