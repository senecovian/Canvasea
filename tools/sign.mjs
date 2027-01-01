import { execFileSync } from "node:child_process";
import { createCipheriv, createDecipheriv, createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, scryptSync, sign } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SIGNED = ["src", "loader", "installer/windows.ps1", "installer/unix.sh", "installer/canvasfox.ico"];
const PLACES = [
  ["src/core/release.mjs", /(KEY = ")[^"]*/, "spki"],
  ["installer/unix.sh", /(release_key=')[^']*/, "spki"],
  ["installer/windows.ps1", /(\$releaseKey = ')[^']*/, "modulus"],
  ["installer/setup/Setup.cs", /(ReleaseKey = ")[^"]*/, "modulus"],
];
const MIN = 12;

const stretch = (passphrase, salt) => scryptSync(passphrase.normalize(), salt, 32, { N: 2 ** 17, r: 8, p: 1, maxmem: 2 ** 28 });

export function createKey(passphrase, file) {
  const pair = generateKeyPairSync("rsa", { modulusLength: 3072 });
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", stretch(passphrase, salt), iv);
  const data = Buffer.concat([cipher.update(pair.privateKey.export({ type: "pkcs8", format: "der" })), cipher.final()]);
  const box = { salt, iv, tag: cipher.getAuthTag(), data };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(box).map(([k, v]) => [k, v.toString("base64")]))), { flag: "wx", mode: 0o600 });
  return pair.publicKey;
}

export function openKey(passphrase, file) {
  const box = Object.fromEntries(Object.entries(JSON.parse(readFileSync(file, "utf8"))).map(([k, v]) => [k, Buffer.from(v, "base64")]));
  const decipher = createDecipheriv("aes-256-gcm", stretch(passphrase, box.salt), box.iv);
  decipher.setAuthTag(box.tag);
  try {
    return createPrivateKey({ key: Buffer.concat([decipher.update(box.data), decipher.final()]), type: "pkcs8", format: "der" });
  } catch {
    throw new Error("Wrong passphrase.");
  }
}

const spki = key => key.export({ type: "spki", format: "der" }).toString("base64");

export function embed(root, publicKey) {
  const values = { spki: spki(publicKey), modulus: Buffer.from(publicKey.export({ format: "jwk" }).n, "base64url").toString("base64") };
  for (const [path, pattern, kind] of PLACES) {
    const text = readFileSync(join(root, path), "utf8");
    if (!pattern.test(text)) {
      throw new Error(`No key slot in ${path}`);
    }
    writeFileSync(join(root, path), text.replace(pattern, (_, start) => start + values[kind]));
  }
}

export function signRelease(root, privateKey) {
  const git = (...args) => execFileSync("git", args, { cwd: root, maxBuffer: 1 << 26 });
  const dirty = git("status", "--porcelain", "--untracked-files=all", "--", ...SIGNED).toString().split("\n").filter(line => line && line[1] !== " ");
  if (dirty.length) {
    throw new Error(`Commit or stage these first:\n${dirty.join("\n")}`);
  }
  const blob = path => git("cat-file", "blob", `:${path}`);
  const pinned = blob("src/core/release.mjs").toString().match(/KEY = "([^"]*)"/)[1];
  if (pinned && pinned !== spki(createPublicKey(privateKey))) {
    throw new Error("This key does not match the one in src/core/release.mjs.");
  }
  const version = blob("src/version.txt").toString().trim();
  const paths = git("ls-files", "-z", "--", ...SIGNED).toString().split("\0").filter(Boolean).sort();
  const manifest = [`version ${version}`, ...paths.map(path => `${createHash("sha256").update(blob(path)).digest("hex")}  ${path}`), ""].join("\n");
  writeFileSync(join(root, "release.txt"), manifest);
  writeFileSync(join(root, "release.sig"), sign("sha256", Buffer.from(manifest), privateKey).toString("base64").replace(/.{1,64}/g, "$&\n"));
  git("add", "release.txt", "release.sig");
  return version;
}

const ask = question =>
  new Promise((done, fail) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
      fail(new Error("Run this in your own PowerShell window: the passphrase is typed by hand."));
      return;
    }
    let typed = "";
    const finish = () => {
      stdin.off("data", read).setRawMode(false).pause();
      stdout.write("\n");
    };
    const read = chunk => {
      for (const c of chunk) {
        if (c === "\r" || c === "\n") {
          finish();
          return done(typed);
        }
        if (c === "\u0003") {
          finish();
          return fail(new Error("Cancelled."));
        }
        typed = c === "\b" || c === "\u007f" ? typed.slice(0, -1) : typed + c;
      }
    };
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.on("data", read).resume();
  });

async function main(command) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const file = process.env.CANVASFOX_KEY ?? join(homedir(), ".canvasfox", "release-key.json");
  if (command === "key") {
    if (existsSync(file)) {
      throw new Error(`A key already exists: ${file}`);
    }
    const passphrase = await ask(`New passphrase (${MIN} characters or more): `);
    if (passphrase.length < MIN || passphrase !== (await ask("Again: "))) {
      throw new Error("Too short, or the two did not match.");
    }
    embed(root, createKey(passphrase, file));
    if (process.platform === "win32") {
      execFileSync(process.execPath, [join(root, "tools", "setup.mjs")], { stdio: "inherit" });
    }
    console.log(`Key saved: ${file}\nBack it up offline. Commit the changed files, then run: node tools/sign.mjs`);
  } else if (!command) {
    const version = signRelease(root, openKey(await ask("Passphrase: "), file));
    console.log(`Signed ${version}. Now: git commit -m "release: sign ${version}"`);
  } else {
    throw new Error("Usage: node tools/sign.mjs [key]");
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv[2]).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
