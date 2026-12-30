import net from "node:net";

const RETRY_MS = 200;

const dial = port =>
  new Promise((resolve, reject) => {
    const socket = net.connect(port, "127.0.0.1", () => resolve(socket));
    socket.once("error", reject);
  });

async function open(port, deadline) {
  for (;;) {
    try {
      return await dial(port);
    } catch (error) {
      if (Date.now() > deadline) {
        throw error;
      }
      await new Promise(r => setTimeout(r, RETRY_MS));
    }
  }
}

export async function connect(port, timeout = 60000) {
  const socket = await open(port, Date.now() + timeout);
  const pending = new Map();
  let buffer = Buffer.alloc(0);
  let seq = 0;
  let hello;
  const greeted = new Promise(r => (hello = r));

  const receive = message => {
    if (!Array.isArray(message)) {
      return hello();
    }
    const [, id, error, result] = message;
    const { resolve, reject } = pending.get(id);
    pending.delete(id);
    error ? reject(new Error(`${error.message}\n${error.stacktrace ?? ""}`)) : resolve(result);
  };

  socket.on("data", chunk => {
    buffer = Buffer.concat([buffer, chunk]);
    for (;;) {
      const colon = buffer.indexOf(":");
      const end = colon + 1 + Number(buffer.subarray(0, colon));
      if (colon < 0 || buffer.length < end) {
        return;
      }
      const message = JSON.parse(buffer.subarray(colon + 1, end));
      buffer = buffer.subarray(end);
      receive(message);
    }
  });
  socket.on("error", () => {});
  socket.on("close", () => pending.forEach(p => p.reject(new Error("Firefox closed the connection"))));
  await greeted;

  return {
    send(command, params = {}) {
      const body = JSON.stringify([0, ++seq, command, params]);
      socket.write(`${Buffer.byteLength(body)}:${body}`);
      return new Promise((resolve, reject) => pending.set(seq, { resolve, reject }));
    },
    end: () => socket.destroy(),
  };
}
