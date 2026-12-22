import {
  DEFAULT_MONETIZATION_FLAGS,
  EDUCATION_ECOSYSTEM_CATEGORIES,
} from '../src/data/v6EcosystemData';

/**
 * Vercel Serverless Function handler returning V6.0 taxonomy (HH01-HH16) and sandbox monetization flags.
 */
export default function handler(
  _req: { method?: string },
  res: { setHeader: (k: string, v: string) => void; status: (c: number) => { json: (body: unknown) => void } }
) {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).json({
    version: 'v6.0.0-rc1',
    categories: EDUCATION_ECOSYSTEM_CATEGORIES,
    monetizationFlags: DEFAULT_MONETIZATION_FLAGS,
    livePaymentsEnabled: false,
  });
}
