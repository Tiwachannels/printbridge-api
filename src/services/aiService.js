import { chatCompletion } from '../helpers/groqHelper.js';
import { AppError } from '../utils/AppError.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const buildSystemPrompt = () => {
  const today = new Date().toISOString().slice(0, 10);
  return (
    `You extract print job details from a customer's message. Today is ${today}. ` +
    'Reply with JSON only, in exactly this shape: ' +
    '{"title": string, "quantity": number or null, "specs": string or null, "dueDate": "YYYY-MM-DD" or null, "missing": string[]}. ' +
    'Never invent values. Use null when something is unknown and list it in "missing".'
  );
};

// Every field is checked before it leaves this file.
const normalizeDraft = (raw) => {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AppError(
      'The AI returned an unreadable answer. Please enter the order manually.',
      503,
    );
  }

  return {
    title: typeof parsed.title === 'string' ? parsed.title.trim() : '',
    quantity:
      Number.isInteger(parsed.quantity) && parsed.quantity > 0
        ? parsed.quantity
        : null,
    specs: typeof parsed.specs === 'string' ? parsed.specs.trim() : null,
    dueDate:
      typeof parsed.dueDate === 'string' && DATE_PATTERN.test(parsed.dueDate)
        ? parsed.dueDate
        : null,
    missing: Array.isArray(parsed.missing) ? parsed.missing.map(String) : [],
  };
};

export async function draftOrderFromText(text) {
  const raw = await chatCompletion({ system: buildSystemPrompt(), user: text });
  return normalizeDraft(raw);
}
