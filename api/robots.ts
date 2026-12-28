import {
  buildRobotsTxt,
  getBaseUrlFromHeaders,
  type SimpleRequestLike,
  type SimpleResponseLike,
} from '../src/server/sharedHandlers.js';

export default function handler(req: SimpleRequestLike, res: SimpleResponseLike) {
  const baseUrl = getBaseUrlFromHeaders(req);
  const txt = buildRobotsTxt(baseUrl);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send?.(txt);
}
