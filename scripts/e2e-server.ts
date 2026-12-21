import { createServer } from "node:http";
import { createService } from "../lib/server/service";
import { buildProductReport } from "../lib/saju/product-report";
import { memoryDatabase } from "./product-test-fixtures";

const database = memoryDatabase();
const handle = createService({
  database: () => database,
  report: async (day, publish) => {
    const report = buildProductReport(day);
    const [first] = report.sections;
    publish?.({ type: "section", value: first, source: "local" });
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return report;
  },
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
  if (response.body) {
    const reader = response.body.getReader();
    res.once("close", () => void reader.cancel());
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
  }
  res.end();
}).listen(8788, "127.0.0.1");
