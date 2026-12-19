// Checks the live card in a real Chrome. With `npm run dev -- --port 5192` running: node trial/wild/live.ts, then open http://localhost:5192/trial/wild/live.html
import { createServer } from "node:http";
createServer(async (req, res) => {
  let body = ""; for await (const c of req) body += c;
  res.end();
  if (req.method !== "POST") return;
  for (const [k, v] of Object.entries(JSON.parse(body))) { console.log(`[${k}]`, v); if (k === "done") process.exit(); }
}).listen(5194, "localhost");
setTimeout(() => { console.error("no answer"); process.exit(1); }, 300000);
