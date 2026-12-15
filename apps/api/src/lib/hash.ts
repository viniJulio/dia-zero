const encoder = new TextEncoder();

/** SHA-256 em hexadecimal (Web Crypto — disponível no Workers e no Node 20+). */
export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Comparação de textos em tempo constante (evita "timing attack" ao conferir senhas).
 * Comparamos os hashes — que têm sempre o mesmo tamanho — e não os textos originais.
 */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([sha256Hex(a), sha256Hex(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  return diff === 0;
}
