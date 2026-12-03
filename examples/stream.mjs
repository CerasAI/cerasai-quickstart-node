import { CerasAIClient } from "../src/client.mjs";

const client = new CerasAIClient();
const model = process.env.CERASAI_MODEL || "zai-org/GLM-5.3-Flash";

let finalUsage = null;
for await (const chunk of client.streamChatCompletion({
  model,
  messages: [{ role: "user", content: "List three best practices for API retry logic." }],
  max_tokens: 512,
})) {
  const delta = chunk.choices?.[0]?.delta;
  if (delta?.content) process.stdout.write(delta.content);
  if (chunk.usage) finalUsage = chunk.usage;
}

console.log("\n\nUsage:", finalUsage);
