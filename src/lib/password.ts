import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'

const KEY_LENGTH = 64

/** Hash a plaintext password into a `salt:hash` string using scrypt (Node built-in, no extra dependency). */
export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(plain, salt, KEY_LENGTH).toString('hex')
  return `${salt}:${derived}`
}

/** Verify a plaintext password against a stored `salt:hash` string. */
export function verifyPassword(plain: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const derived = scryptSync(plain, salt, KEY_LENGTH)
  const storedBuf = Buffer.from(hash, 'hex')
  if (derived.length !== storedBuf.length) return false
  return timingSafeEqual(derived, storedBuf)
}
