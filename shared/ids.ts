const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function randomId(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const byte of bytes) out += ALPHABET[byte % ALPHABET.length];
  return out;
}

export function orderId(now: Date): string {
  return `WP-${now.getUTCFullYear()}-${randomId(6).toUpperCase()}`;
}

export function isOrderId(value: string): boolean {
  return /^WP-\d{4}-[A-HJ-KMNP-Z2-9]{6}$/.test(value);
}

export function isPublicId(value: string): boolean {
  return /^[a-hj-kmnp-z2-9]{12}$/.test(value);
}
