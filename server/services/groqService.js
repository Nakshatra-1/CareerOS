import crypto from 'crypto';
import Groq from 'groq-sdk';
import { getGroqConfigStatus } from './groqConfig.js';

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const responseCache = new Map();

export class AiServiceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getGroqClient() {
  const { configured, model } = getGroqConfigStatus();
  if (!configured) {
    throw new AiServiceError(
      503,
      'AI_NOT_CONFIGURED',
      'Groq API key is not configured on the server. Add GROQ_API_KEY to your backend .env file and restart the server.'
    );
  }

  const client = new Groq({
    apiKey: process.env.GROQ_API_KEY.trim(),
    timeout: 30000,
    maxRetries: 2,
  });

  return { client, model };
}

function buildCacheKey(namespace, payload) {
  const { model } = getGroqConfigStatus();
  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify({ namespace, model, payload }))
    .digest('hex');
  return `${namespace}:${hash}`;
}

function getCached(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (responseCache.size > 200) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function parseJsonSafely(rawContent) {
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    throw new AiServiceError(
      502,
      'EMPTY_AI_RESPONSE',
      'The AI model returned an empty response. Please try again.'
    );
  }

  const trimmed = rawContent.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Fallback: strip markdown fences or extract outer JSON object
    const unfenced = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      return JSON.parse(unfenced);
    } catch {
      const start = unfenced.indexOf('{');
      const end = unfenced.lastIndexOf('}');
      if (start !== -1 && end > start) {
        try {
          return JSON.parse(unfenced.slice(start, end + 1));
        } catch {
          // Fall through to error
        }
      }
    }
  }

  throw new AiServiceError(
    502,
    'INVALID_AI_JSON',
    'The AI returned an unexpected response format. Please try again.'
  );
}

function mapGroqError(error) {
  if (error instanceof AiServiceError) {
    return error;
  }

  const status = error?.status || error?.response?.status;
  if (status === 429) {
    return new AiServiceError(
      429,
      'RATE_LIMITED',
      'Groq API rate limit reached. Please wait a few seconds and try again.'
    );
  }
  if (status === 401 || status === 403) {
    return new AiServiceError(
      503,
      'AI_AUTH_FAILED',
      'The server Groq API key was rejected. Check GROQ_API_KEY in your backend .env file.'
    );
  }
  if (error?.name === 'APIConnectionTimeoutError' || status === 408 || status === 504) {
    return new AiServiceError(
      504,
      'AI_TIMEOUT',
      'The AI request timed out. Please try again.'
    );
  }

  return new AiServiceError(
    502,
    'AI_UPSTREAM_ERROR',
    'Unable to reach the Groq AI service right now. Please try again shortly.'
  );
}

export function formatProfileContext(profile) {
  return [
    `Name: ${profile.name}`,
    `College: ${profile.college}`,
    `Degree/Branch: ${profile.degreeBranch}`,
    `Academic Year: ${profile.academicYear}`,
    `Graduation Year: ${profile.graduationYear}`,
    `Interests: ${profile.interests?.length ? profile.interests.join(', ') : 'None listed'}`,
    `Current Skills: ${profile.skills?.length ? profile.skills.join(', ') : 'None listed'}`,
    `Career Goals: ${profile.careerGoals}`,
    `Weekly Learning Hours: ${profile.weeklyHours}`,
    profile.targetRole ? `Active Target Role: ${profile.targetRole}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

export async function runStructuredCompletion({
  namespace,
  cachePayload,
  forceRefresh = false,
  systemPrompt,
  userPrompt,
  jsonSchema,
  reasoningEffort = 'low',
  maxCompletionTokens = 2400,
}) {
  const cacheKey = buildCacheKey(namespace, cachePayload);
  if (!forceRefresh) {
    const cached = getCached(cacheKey);
    if (cached) {
      return { data: cached, cached: true };
    }
  }

  const { client, model } = getGroqClient();

  try {
    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: jsonSchema.name,
          strict: true,
          schema: jsonSchema.schema,
        },
      },
      reasoning_effort: reasoningEffort,
      max_completion_tokens: Math.max(2048, maxCompletionTokens),
      temperature: 0.4,
    });

    const rawText = completion?.choices?.[0]?.message?.content;
    const parsed = parseJsonSafely(rawText);
    setCached(cacheKey, parsed);
    return { data: parsed, cached: false };
  } catch (error) {
    throw mapGroqError(error);
  }
}

export async function runAgentCompletion({
  systemPrompt,
  messages,
  reasoningEffort = 'medium',
  maxCompletionTokens = 1600,
}) {
  const { client, model } = getGroqClient();

  try {
    const completion = await client.chat.completions.create({
      model,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      reasoning_effort: reasoningEffort,
      max_completion_tokens: maxCompletionTokens,
      temperature: 0.6,
    });

    const reply = completion?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new AiServiceError(
        502,
        'EMPTY_AI_RESPONSE',
        'Your AI Career Agent returned an empty reply. Please try again.'
      );
    }

    return { reply };
  } catch (error) {
    throw mapGroqError(error);
  }
}
