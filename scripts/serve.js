import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const root = new URL("../", import.meta.url);
const types = { js: "text/javascript", css: "text/css", html: "text/html" };
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  const file = path === "/" ? "/demo/index.html" : path;
  if (!/^\/(demo|src)\/[a-z0-9-]+\.(js|css|html)$/.test(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  try {
    const body = await readFile(new URL(file.slice(1), root));
    res.writeHead(200, {
      "Content-Type": types[file.split(".").pop()] + "; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy":
        "default-src 'self'; connect-src 'none'; frame-ancestors 'none'",
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(port, "127.0.0.1", () =>
  console.log("MedQHub Core at http://127.0.0.1:" + port),
);
