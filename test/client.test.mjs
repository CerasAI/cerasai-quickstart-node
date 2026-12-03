import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { CerasAIClient, CerasAIError } from "../src/client.mjs";

async function startMockGateway() {
  let retryCount = 0;
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bodyText = Buffer.concat(chunks).toString("utf8");
    const body = bodyText ? JSON.parse(bodyText) : null;

    if (req.url === "/v1/models" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json", "x-request-id": "req-models-1" });
      res.end(JSON.stringify({
        object: "list",
        data: [
          { id: "zai-org/GLM-5.3-Flash", object: "model" },
          { id: "deepseek-ai/DeepSeek-V4.1-Flash-1017", object: "model" },
          { id: "moonshotai/Kimi-K3.1-Pro", object: "model" },
        ],
      }));
      return;
    }

    if (req.url === "/v1/chat/completions" && req.method === "POST") {
      if (req.headers.authorization !== "Bearer sk-ceras-test") {
        res.writeHead(401, { "Content-Type": "application/json", "x-request-id": "req-401" });
        res.end(JSON.stringify({
          error: { message: "Invalid API key", type: "authentication_error", code: "invalid_api_key" },
        }));
        return;
      }
      if (body.model === "retry-once" && retryCount === 0) {
        retryCount++;
        res.writeHead(429, {
          "Content-Type": "application/json",
          "Retry-After": "0",
          "x-request-id": "req-429",
        });
        res.end(JSON.stringify({
          error: { message: "Rate limit exceeded", type: "rate_limit_error", code: "rate_limit_exceeded" },
        }));
        return;
      }
      if (body.stream) {
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          "x-request-id": "req-stream-1",
        });
        res.write('data: {"id":"cmpl-1","choices":[{"delta":{"reasoning_content":"think"}}]}\n\n');
        res.write('data: {"id":"cmpl-1","choices":[{"delta":{"content":"Hello "}}]}\n\n');
        res.write('data: {"id":"cmpl-1","choices":[{"delta":{"content":"CerasAI"}}],"usage":{"prompt_tokens":10,"completion_tokens":4}}\n\n');
        res.write("data: [DONE]\n\n");
        res.end();
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json", "x-request-id": "req-chat-1" });
      res.end(JSON.stringify({
        id: "cmpl-1",
        model: body.model,
        choices: [{ index: 0, message: { role: "assistant", content: "Hello from mock!" }, finish_reason: "stop" }],
        usage: { prompt_tokens: 12, completion_tokens: 4, total_tokens: 16 },
      }));
      return;
    }

    if (req.url === "/v1/messages" && req.method === "POST") {
      if (req.headers["x-api-key"] !== "sk-ceras-test") {
        res.writeHead(401, { "Content-Type": "application/json", "x-request-id": "req-msg-401" });
        res.end(JSON.stringify({
          type: "error",
          error: { type: "authentication_error", message: "Invalid key" },
        }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json", "x-request-id": "req-msg-1" });
      res.end(JSON.stringify({
        id: "msg-1",
        type: "message",
        role: "assistant",
        model: body.model,
        content: [{ type: "text", text: "Hello Anthropic schema!" }],
      }));
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "Not found" } }));
  });

  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}/v1` };
}

test("listModels works without an API key", async () => {
  const { server, baseUrl } = await startMockGateway();
  try {
    const client = new CerasAIClient({ apiKey: "", baseUrl });
    const result = await client.listModels();
    assert.equal(result.object, "list");
    assert.equal(result.data.length, 3);
    assert.equal(result.requestId, "req-models-1");
  } finally {
    server.close();
  }
});

test("createChatCompletion sends Bearer auth and returns x-request-id", async () => {
  const { server, baseUrl } = await startMockGateway();
  try {
    const client = new CerasAIClient({ apiKey: "sk-ceras-test", baseUrl });
    const res = await client.createChatCompletion({
      model: "deepseek-ai/DeepSeek-V4.1-Flash-1017",
      messages: [{ role: "user", content: "Hi" }],
    });
    assert.equal(res.choices[0].message.content, "Hello from mock!");
    assert.equal(res.requestId, "req-chat-1");
  } finally {
    server.close();
  }
});

test("createChatCompletion retries 429 and succeeds", async () => {
  const { server, baseUrl } = await startMockGateway();
  try {
    const client = new CerasAIClient({ apiKey: "sk-ceras-test", baseUrl, maxRetries: 2, baseDelayMs: 5 });
    const res = await client.createChatCompletion({
      model: "retry-once",
      messages: [{ role: "user", content: "Retry me" }],
    });
    assert.equal(res.choices[0].message.content, "Hello from mock!");
  } finally {
    server.close();
  }
});

test("streamChatCompletion yields SSE chunks and final usage", async () => {
  const { server, baseUrl } = await startMockGateway();
  try {
    const client = new CerasAIClient({ apiKey: "sk-ceras-test", baseUrl });
    let text = "";
    let usage = null;
    for await (const chunk of client.streamChatCompletion({
      model: "zai-org/GLM-5.3-Flash",
      messages: [{ role: "user", content: "Stream" }],
    })) {
      text += chunk.choices?.[0]?.delta?.content || "";
      if (chunk.usage) usage = chunk.usage;
    }
    assert.equal(text, "Hello CerasAI");
    assert.equal(usage.completion_tokens, 4);
  } finally {
    server.close();
  }
});

test("createMessage uses x-api-key and Anthropic schema", async () => {
  const { server, baseUrl } = await startMockGateway();
  try {
    const client = new CerasAIClient({ apiKey: "sk-ceras-test", baseUrl });
    const msg = await client.createMessage({
      model: "moonshotai/Kimi-K3.1-Pro",
      max_tokens: 128,
      messages: [{ role: "user", content: "Hello" }],
    });
    assert.equal(msg.content[0].text, "Hello Anthropic schema!");
    assert.equal(msg.requestId, "req-msg-1");
  } finally {
    server.close();
  }
});

test("validation and 401 errors throw CerasAIError", async () => {
  const { server, baseUrl } = await startMockGateway();
  try {
    const noKey = new CerasAIClient({ apiKey: "", baseUrl });
    await assert.rejects(
      () => noKey.createChatCompletion({ model: "zai-org/GLM-5.3-Flash", messages: [{ role: "user", content: "Hi" }] }),
      err => err instanceof CerasAIError && err.status === 401 && err.code === "missing_api_key",
    );

    const badKey = new CerasAIClient({ apiKey: "sk-ceras-wrong", baseUrl });
    await assert.rejects(
      () => badKey.createChatCompletion({ model: "zai-org/GLM-5.3-Flash", messages: [{ role: "user", content: "Hi" }] }),
      err => err instanceof CerasAIError && err.status === 401 && err.requestId === "req-401",
    );

    await assert.rejects(
      () => badKey.createChatCompletion({ model: "", messages: [] }),
      err => err instanceof CerasAIError && err.status === 400,
    );
  } finally {
    server.close();
  }
});

test("streamChatCompletion supports early break and retry honors AbortSignal", async () => {
  const { server, baseUrl } = await startMockGateway();
  try {
    const client = new CerasAIClient({ apiKey: "sk-ceras-test", baseUrl, maxRetries: 2, baseDelayMs: 5000 });
    let seen = 0;
    for await (const _chunk of client.streamChatCompletion({
      model: "zai-org/GLM-5.3-Flash",
      messages: [{ role: "user", content: "Break early" }],
    })) {
      seen++;
      break;
    }
    assert.equal(seen, 1);

    const ac = new AbortController();
    setTimeout(() => ac.abort(new Error("user_aborted")), 25);
    await assert.rejects(
      () => client.createChatCompletion(
        { model: "retry-once", messages: [{ role: "user", content: "Cancel retry" }] },
        { signal: ac.signal },
      ),
      /user_aborted/,
    );
  } finally {
    server.close();
  }
});
