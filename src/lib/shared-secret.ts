import { createHash, timingSafeEqual } from 'node:crypto'

/** True only when the secret is set and `given` is the same. Takes equally long for every wrong guess. */
export function isSecret(given: string | null, secret: string | undefined): boolean {
  if (!given || !secret) return false
  const digest = (v: string) => createHash('sha256').update(v).digest()
  return timingSafeEqual(digest(given), digest(secret))
}
