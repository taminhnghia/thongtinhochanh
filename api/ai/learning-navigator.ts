import {
  applyHandlerResult,
  getClientIpFromReq,
  handleAiLearningNavigator,
  type SimpleRequestLike,
  type SimpleResponseLike,
} from '../../src/server/sharedHandlers.js';

export default async function handler(req: SimpleRequestLike, res: SimpleResponseLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }
  const result = await handleAiLearningNavigator(req.body, getClientIpFromReq(req));
  applyHandlerResult(res, result);
}
