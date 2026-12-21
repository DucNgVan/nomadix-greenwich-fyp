const DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
const DEFAULT_MAX_OUTPUT_TOKENS = 16384;
const DEFAULT_THINKING_BUDGET = 6144;
const DEFAULT_TIMEOUT_MS = 75000;

function extractCleanJson(text) {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced && fenced[1]) {
    return JSON.parse(fenced[1].trim());
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
  }
  return JSON.parse(trimmed);
}

function attachTelemetry(parsed, meta) {
  if (!parsed || typeof parsed !== 'object') return parsed;
  try {
    Object.defineProperty(parsed, '_llmMeta', {
      value: meta,
      enumerable: false,
      configurable: true,
      writable: true,
    });
  } catch (_) {}
  return parsed;
}

async function requestGemini({
  modelName,
  apiKey,
  systemPrompt,
  userPrompt,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  useSearch = false,
  maxOutputTokens = DEFAULT_MAX_OUTPUT_TOKENS,
  thinkingBudget = DEFAULT_THINKING_BUDGET,
  disableThinkingConfig = false,
}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelName
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (typeof timer.unref === 'function') timer.unref();

  const supportsThinking = !disableThinkingConfig && /gemini-2\.5|gemini-3/i.test(modelName);
  const generationConfig = {
    temperature: 0.25,
    maxOutputTokens: Math.max(1024, Number(maxOutputTokens) || DEFAULT_MAX_OUTPUT_TOKENS),
    ...(useSearch ? {} : { responseMimeType: 'application/json' }),
    ...(supportsThinking && Number(thinkingBudget) > 0
      ? { thinkingConfig: { thinkingBudget: Number(thinkingBudget) } }
      : {}),
  };

  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig,
    ...(useSearch ? { tools: [{ google_search: {} }] } : {}),
  };

  const startedAt = Date.now();
  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      const err = new Error(`Gemini HTTP ${response.status} (${modelName}): ${errBody.slice(0, 220)}`);
      err.status = response.status;
      err.errBody = errBody;
      throw err;
    }

    const data = await response.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const rawText = parts
      .filter((p) => !p.thought)
      .map((p) => p.text || '')
      .join('\n')
      .trim();

    if (!rawText) {
      throw new Error(`Empty response from Gemini (${modelName})`);
    }

    const parsed = extractCleanJson(rawText);
    const usage = data?.usageMetadata || {};
    return attachTelemetry(parsed, {
      model: modelName,
      latencyMs: Date.now() - startedAt,
      promptTokens: Number(usage.promptTokenCount || 0),
      outputTokens: Number(usage.candidatesTokenCount || 0),
      thinkingTokens: Number(usage.thoughtsTokenCount || 0),
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Gemini request timed out after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiJson({
  systemPrompt,
  userPrompt,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  model = null,
  enableSearchGrounding = false,
  maxOutputTokens = DEFAULT_MAX_OUTPUT_TOKENS,
  thinkingBudget = DEFAULT_THINKING_BUDGET,
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }

  const preferred = model || process.env.GEMINI_MODEL;
  const modelsToTry = preferred
    ? [preferred, ...DEFAULT_MODELS.filter((m) => m !== preferred)]
    : DEFAULT_MODELS;

  let lastError = null;

  for (const modelName of modelsToTry) {
    if (enableSearchGrounding) {
      try {
        return await requestGemini({
          modelName,
          apiKey,
          systemPrompt,
          userPrompt,
          timeoutMs,
          useSearch: true,
          maxOutputTokens,
          thinkingBudget,
        });
      } catch (searchErr) {
        lastError = searchErr;
      }
    }

    try {
      return await requestGemini({
        modelName,
        apiKey,
        systemPrompt,
        userPrompt,
        timeoutMs,
        useSearch: false,
        maxOutputTokens,
        thinkingBudget,
      });
    } catch (err) {
      lastError = err;
      // If a preview/older endpoint rejects thinkingConfig with 400, immediately retry without thinkingConfig
      if (err.status === 400 && /thinking|generationconfig|unknown name/i.test(`${err.message} ${err.errBody || ''}`)) {
        try {
          return await requestGemini({
            modelName,
            apiKey,
            systemPrompt,
            userPrompt,
            timeoutMs,
            useSearch: false,
            maxOutputTokens,
            thinkingBudget: 0,
            disableThinkingConfig: true,
          });
        } catch (retryErr) {
          lastError = retryErr;
        }
      }

      if (
        err.status === 404 ||
        err.status === 429 ||
        err.status === 500 ||
        err.status === 502 ||
        err.status === 503 ||
        err.status === 504
      ) {
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new Error('Gemini API call failed');
}

module.exports = {
  callGeminiJson,
  extractCleanJson,
  DEFAULT_MAX_OUTPUT_TOKENS,
  DEFAULT_THINKING_BUDGET,
  DEFAULT_TIMEOUT_MS,
};
