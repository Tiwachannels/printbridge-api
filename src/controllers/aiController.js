import * as aiService from '../services/aiService.js';
import { sendSuccess } from '../utils/response.js';

export const draftOrder = async (req, res) => {
  const draft = await aiService.draftOrderFromText(req.body.text);

  // Nothing is saved until a person confirms it.
  return sendSuccess(res, {
    message: 'Draft created. Please review it before saving.',
    data: { status: 'SUGGESTION', needsReview: true, draft },
  });
};
