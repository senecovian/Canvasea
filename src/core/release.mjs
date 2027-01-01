export const KEY = "";

const ALGORITHM = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
const decode = text => Uint8Array.from(atob(text.replace(/\s/g, "")), c => c.charCodeAt(0));
const hex = buffer => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, "0")).join("");

export const digest = async bytes => hex(await crypto.subtle.digest("SHA-256", bytes));

export async function signedFiles(key, manifest, signature) {
  const imported = await crypto.subtle.importKey("spki", decode(key), ALGORITHM, false, ["verify"]);
  if (!(await crypto.subtle.verify(ALGORITHM, imported, decode(signature), manifest))) {
    return null;
  }
  const [head, ...lines] = new TextDecoder().decode(manifest).split("\n");
  return { version: head.replace("version ", ""), files: new Map(lines.filter(Boolean).map(line => [line.slice(66), line.slice(0, 64)])) };
}
