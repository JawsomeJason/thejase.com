import path from "node:path";
import { after } from "node:test";
import { dev } from "astro";

export async function devServer() {
  const server = await dev({ root: path.join(import.meta.dirname, ".."), logLevel: "error", server: { host: "127.0.0.1", port: 0 }, vite: { server: { watch: null } } });
  after(() => server.stop());
  return `http://127.0.0.1:${server.address.port}`;
}
