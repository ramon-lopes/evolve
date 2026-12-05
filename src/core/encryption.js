const encode = (bytes) => {
  let s = "";
  for (let offset = 0; offset < bytes.length; offset += 8192)
    s += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return btoa(s);
};
const decode = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
async function key(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function encrypt(text, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(password, salt),
    new TextEncoder().encode(text),
  );
  return JSON.stringify({
    format: "evolve-encrypted",
    version: 1,
    salt: encode(salt),
    iv: encode(iv),
    data: encode(new Uint8Array(data)),
  });
}
export async function decrypt(file, password) {
  try {
    if (file.version !== 1) throw Error();
    const salt = decode(file.salt),
      iv = decode(file.iv);
    if (salt.length !== 16 || iv.length !== 12) throw Error();
    const bytes = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      await key(password, salt),
      decode(file.data),
    );
    return new TextDecoder().decode(bytes);
  } catch {
    throw Error("Senha incorreta ou arquivo danificado.");
  }
}
