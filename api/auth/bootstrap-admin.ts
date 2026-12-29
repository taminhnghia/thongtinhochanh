import {
  applyHandlerResult,
  handleBootstrapPrimarySuperAdmin,
  type SimpleRequestLike,
  type SimpleResponseLike,
} from '../../src/server/sharedHandlers.js';

export default async function handler(req: SimpleRequestLike, res: SimpleResponseLike) {
  if (req.method && req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  applyHandlerResult(res, await handleBootstrapPrimarySuperAdmin(req.headers));
}
