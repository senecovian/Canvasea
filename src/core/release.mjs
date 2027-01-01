export const KEY = "MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAmU73nSwgcCKUR12EwZsM26XB7vOZtjascXkH5uWEAHJDOjq3LGbu6Es9+2wF3famVbGhrKHBdQtSqWbscHErq+Uzb9Pq5spY7a26eG8sIRd+UBmOZpwuY2T+UkpZamzeZsJo2SvuErNEFmh2Aeq+DvFRtCgoeM0lRzjmq24riFRo1l29t7n/L17GhyiD0z7zqh7xKTT+/zmtor4DClR7hPUphyzGEo8+hr83mtg6G+G/J7ZpkcH+WM6gRDZaJ9fCPh/QFkQU8Fu3Xq64dMAOuFIQ/+qbrsmpcGHbxQdmy47wNAs8QeQMlUN1bLW2dLWeM8rNhtBuuE2Rvs8KIrkU8Sigge/uBRAcEPsctMCNLVi50tMyw+vjdRM8R6v13jwuQla9ACOXU+LajAgECgXj1Nrkld6Nf6cgpgvfo49X8DuUO3XwD6gKR4VeesYjuL+iWzowmxTumuMoErHd2IXuccCUjH2Qy727UZUcCZoYmZXPW8pMAF/Z0JdMDeEwru31AgMBAAE=";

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
