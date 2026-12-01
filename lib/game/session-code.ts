/** No 0/O or 1/I, so codes read cleanly off a projector. */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 4;

function cryptoUniform(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
}

/** Random join code like "K7Q2". Uniqueness is enforced by the database; callers retry on conflict. */
export function generateSessionCode(random: () => number = cryptoUniform): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  }
  return code;
}
