import {
  applyHandlerResult,
  handlePartnerEntitlement,
  type SimpleRequestLike,
  type SimpleResponseLike,
} from '../../src/server/sharedHandlers.js';

export default function handler(req: SimpleRequestLike, res: SimpleResponseLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }
  applyHandlerResult(res, handlePartnerEntitlement(req.body));
}
