import { createServer } from "node:http";
import { createService } from "../lib/server/service";
import { buildProductReport } from "../lib/saju/product-report";
import { memoryDatabase } from "./product-test-fixtures";

const database = memoryDatabase();
const handle = createService({
  database: () => database,
  report: async (day) => buildProductReport(day),
  image: async () => null,
});

createServer(async (req, res) => {
  if (req.url === "/health") {
    res.end("ok");
    return;
  }
  const chunks: Uint8Array[] = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const response = await handle(new Request(`http://127.0.0.1:8788${req.url}`, {
    method: req.method,
    headers: req.headers as Record<string, string>,
    body,
  }));
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(await response.text());
}).listen(8788, "127.0.0.1");
