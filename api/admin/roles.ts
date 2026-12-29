import {
  applyHandlerResult,
  handleAdminRoles,
  type SimpleRequestLike,
  type SimpleResponseLike,
} from '../../src/server/sharedHandlers.js';

export default async function handler(req: SimpleRequestLike, res: SimpleResponseLike) {
  if (req.method && req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  applyHandlerResult(res, await handleAdminRoles(req.method || 'GET', req.headers, req.body));
}
