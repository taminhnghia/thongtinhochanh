/**
 * Vercel Serverless Function handler for trusted server clock (`GET /api/catalog-time`).
 * Note: Express `server.ts` serves `GET /api/catalog/time` in Node runtime.
 */
export default function handler(
  _req: { method?: string },
  res: { setHeader: (k: string, v: string) => void; status: (c: number) => { json: (body: unknown) => void } }
) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    serverNowIso: new Date().toISOString(),
    timezone: 'Asia/Ho_Chi_Minh',
    source: 'vercel_serverless',
  });
}
