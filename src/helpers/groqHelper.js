import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

const BASE_URL = 'https://api.groq.com/openai/v1';
const TIMEOUT_MS = 10_000;

/**
 * Any failure becomes a 503, so the shop can carry on by hand when the AI is unavailable.
 */
export async function chatCompletion({ system, user }) {
  if (!env.ai.apiKey) {
    throw new AppError('The AI service is not configured', 503);
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ai.apiKey}`,
      },
      body: JSON.stringify({
        model: env.ai.model,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    logger.error('Groq request failed', { error: error.message });
    throw new AppError(
      'The AI service is unavailable. Please enter the order manually.',
      503,
    );
  }

  if (!response.ok) {
    logger.error('Groq returned an error', { status: response.status });
    throw new AppError(
      'The AI service is unavailable. Please enter the order manually.',
      503,
    );
  }

  const result = await response.json();
  return result.choices?.[0]?.message?.content ?? '';
}
