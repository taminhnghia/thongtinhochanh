import {
  applyHandlerResult,
  handleHealthCheck,
  makeServerRequestId,
  type SimpleRequestLike,
  type SimpleResponseLike,
} from '../src/server/sharedHandlers.js';

export default function handler(req: SimpleRequestLike, res: SimpleResponseLike) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const requestId = makeServerRequestId('VHLTH');
  applyHandlerResult(res, handleHealthCheck('vercel_serverless', requestId));
}
