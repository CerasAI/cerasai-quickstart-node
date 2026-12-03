const DEFAULT_BASE_URL = "https://api.cerasai.cloud/v1";
const RETRYABLE_STATUSES = new Set([429, 502, 503]);

function sleepWithSignal(ms, signal) {
  if (!signal) return new Promise(resolve => setTimeout(resolve, ms));
  if (signal.aborted) return Promise.reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export class CerasAIError extends Error {
  constructor(message, { status, code, type, requestId, retryAfter } = {}) {
    super(message);
    this.name = "CerasAIError";
    this.status = status ?? 0;
    this.code = code ?? null;
    this.type = type ?? null;
    this.requestId = requestId ?? null;
    this.retryAfter = retryAfter ?? null;
  }
}

export class CerasAIClient {
  constructor({
    apiKey = process.env.CERASAI_API_KEY,
    baseUrl = process.env.CERASAI_BASE_URL || DEFAULT_BASE_URL,
    maxRetries = 2,
    baseDelayMs = 250,
    fetchImpl = globalThis.fetch,
  } = {}) {
    this.apiKey = apiKey || "";
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.maxRetries = Math.max(0, maxRetries);
    this.baseDelayMs = Math.max(0, baseDelayMs);
    this.fetchImpl = fetchImpl;
  }

  async #request(path, { method = "GET", headers = {}, body, requireAuth = true, signal } = {}) {
    if (requireAuth && !this.apiKey) {
      throw new CerasAIError("CERASAI_API_KEY is required for authenticated endpoints.", {
        status: 401,
        code: "missing_api_key",
        type: "authentication_error",
      });
    }

    const url = `${this.baseUrl}${path}`;
    const finalHeaders = { ...headers };
    if (body !== undefined) finalHeaders["Content-Type"] = "application/json";

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      const response = await this.fetchImpl(url, {
        method,
        headers: finalHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
      });

      const requestId = response.headers.get("x-request-id");
      if (response.ok) {
        return { response, requestId };
      }

      const retryAfterRaw = response.headers.get("retry-after");
      const retryAfter = retryAfterRaw ? Number.parseInt(retryAfterRaw, 10) : null;

      if (RETRYABLE_STATUSES.has(response.status) && attempt < this.maxRetries) {
        await response.body?.cancel().catch(() => {});
        const delayMs = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : this.baseDelayMs * (2 ** attempt);
        await sleepWithSignal(delayMs, signal);
        continue;
      }

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      const errObj = payload?.error || {};
      throw new CerasAIError(
        errObj.message || `CerasAI API returned HTTP ${response.status}`,
        {
          status: response.status,
          code: errObj.code || null,
          type: errObj.type || null,
          requestId: requestId || payload?.request_id || null,
          retryAfter: Number.isFinite(retryAfter) ? retryAfter : null,
        },
      );
    }
  }

  async listModels({ signal } = {}) {
    const { response, requestId } = await this.#request("/models", {
      method: "GET",
      requireAuth: false,
      signal,
    });
    const data = await response.json();
    return { ...data, requestId };
  }

  async createChatCompletion(payload, { signal } = {}) {
    if (!payload?.model || !Array.isArray(payload?.messages) || payload.messages.length === 0) {
      throw new CerasAIError("Both 'model' and a non-empty 'messages' array are required.", {
        status: 400,
        code: "invalid_request",
        type: "invalid_request_error",
      });
    }
    const { response, requestId } = await this.#request("/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: { ...payload, stream: false },
      signal,
    });
    const data = await response.json();
    return { ...data, requestId };
  }

  async *streamChatCompletion(payload, { signal } = {}) {
    if (!payload?.model || !Array.isArray(payload?.messages) || payload.messages.length === 0) {
      throw new CerasAIError("Both 'model' and a non-empty 'messages' array are required.", {
        status: 400,
        code: "invalid_request",
        type: "invalid_request_error",
      });
    }
    const { response, requestId } = await this.#request("/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "text/event-stream",
      },
      body: {
        ...payload,
        stream: true,
        stream_options: payload.stream_options ?? { include_usage: true },
      },
      signal,
    });

    if (!response.body) return;
    const decoder = new TextDecoder();
    const reader = response.body.getReader();
    let buffer = "";
    let finished = false;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const raw = trimmed.slice(5).trim();
          if (!raw || raw === "[DONE]") continue;
          const parsed = JSON.parse(raw);
          yield { ...parsed, requestId };
        }
      }
      const trailing = (buffer + decoder.decode()).trim();
      if (trailing.startsWith("data:")) {
        const raw = trailing.slice(5).trim();
        if (raw && raw !== "[DONE]") {
          yield { ...JSON.parse(raw), requestId };
        }
      }
      finished = true;
    } finally {
      if (!finished) {
        await reader.cancel().catch(() => {});
      }
      reader.releaseLock();
    }
  }

  async createMessage(payload, { anthropicVersion = "2023-06-01", signal } = {}) {
    if (!payload?.model || !payload?.max_tokens || !Array.isArray(payload?.messages) || payload.messages.length === 0) {
      throw new CerasAIError("'model', 'max_tokens', and non-empty 'messages' are required.", {
        status: 400,
        code: "invalid_request",
        type: "invalid_request_error",
      });
    }
    const { response, requestId } = await this.#request("/messages", {
      method: "POST",
      headers: {
        "x-api-key": this.apiKey,
        "anthropic-version": anthropicVersion,
      },
      body: { ...payload, stream: false },
      signal,
    });
    const data = await response.json();
    return { ...data, requestId };
  }
}
