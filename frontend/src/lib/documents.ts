import type { Document } from '../types/document'

/**
 * A document is "pending reception" while it has been derived to an area but
 * has not yet been accepted by the destination (SISGEDO two-phase derivation).
 */
export function isPendingReception(
  doc: Pick<Document, 'status' | 'accepted_at'>,
): boolean {
  return doc.status === 'derivado' && !doc.accepted_at
}
