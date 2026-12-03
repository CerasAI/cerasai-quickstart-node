import { CerasAIClient } from "../src/client.mjs";

const client = new CerasAIClient();
const model = process.env.CERASAI_MODEL || "deepseek-ai/DeepSeek-V4.1-Flash-1017";

const response = await client.createChatCompletion({
  model,
  messages: [{ role: "user", content: "Check the current weather in Jakarta." }],
  tools: [
    {
      type: "function",
      function: {
        name: "get_weather",
        description: "Get the current weather for a city.",
        parameters: {
          type: "object",
          properties: {
            city: { type: "string", description: "City name" },
          },
          required: ["city"],
        },
      },
    },
  ],
  tool_choice: "auto",
  max_tokens: 256,
});

console.log("x-request-id:", response.requestId);
console.log(JSON.stringify(response.choices?.[0]?.message, null, 2));
