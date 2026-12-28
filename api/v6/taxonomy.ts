import {
  applyHandlerResult,
  handleTaxonomy,
  type SimpleRequestLike,
  type SimpleResponseLike,
} from '../../src/server/sharedHandlers.js';

export default function handler(_req: SimpleRequestLike, res: SimpleResponseLike) {
  applyHandlerResult(res, handleTaxonomy());
}
