import { context } from "esbuild";
import { createServer } from "node:http";
import { relative } from "node:path";

const port = Number.parseInt(process.env.PORT || "5500", 10);
const build = await context({
  entryPoints: { bundle: "src/index.js" },
  bundle: true,
  splitting: true,
  format: "esm",
  outdir: "dist",
  chunkNames: "chunks/[name]-[hash]",
  sourcemap: "inline",
  write: false,
});

// The bundle and its chunks, by URL path.
async function getFiles() {
  const result = await build.rebuild();
  return new Map(result.outputFiles.map((file) => [`/${relative("dist", file.path)}`, file.text]));
}

createServer(async (request, response) => {
  const path = new URL(request.url || "/", `http://${request.headers.host}`).pathname;
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Cache-Control", "no-store");

  if (request.method === "OPTIONS") {
    response.writeHead(204, { "Access-Control-Allow-Methods": "GET, OPTIONS" });
    response.end();
    return;
  }

  if (path === "/bundle.js" || path.startsWith("/chunks/")) {
    try {
      const file = (await getFiles()).get(path);
      if (file === undefined) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      response.writeHead(200, { "Content-Type": "application/javascript" });
      response.end(file);
    } catch (error) {
      console.error("[dev] The build failed.", error);
      response.writeHead(500, { "Content-Type": "text/plain" });
      response.end(`The local build failed. ${error.message}`);
    }
    return;
  }

  response.writeHead(404);
  response.end("Not found");
}).listen(port, "127.0.0.1", () => {
  console.log(`The local bundle is at http://127.0.0.1:${port}/bundle.js`);
});
