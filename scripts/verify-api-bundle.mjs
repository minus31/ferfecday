import assert from "node:assert/strict";
import { handleService, isAllowedOrigin } from "../lib/server/api-bundle.mjs";

assert.equal(typeof handleService, "function");
assert.equal(isAllowedOrigin("https://ferfecday.vercel.app"), true);
const response = await handleService(
  new Request("https://ferfecday.vercel.app/api/service", {
    method: "POST",
    body: JSON.stringify({ action: "search-list" }),
  }),
);
assert.equal(response.status, 400);
assert.match((await response.json()).error, /지원하지 않는/);
console.log("PASS: Vercel ESM API bundle loads and rejects retired account actions");

const stagedUrl = "https://ferfecday-stage.vercel.app";
const sameOrigin = await handleService(new Request(`${stagedUrl}/api/service`, {
  method: "OPTIONS",
  headers: { Origin: stagedUrl },
}));
assert.equal(sameOrigin.status, 204);
assert.equal(sameOrigin.headers.get("Access-Control-Allow-Origin"), stagedUrl);
const crossOrigin = await handleService(new Request(`${stagedUrl}/api/service`, {
  method: "OPTIONS",
  headers: { Origin: "https://other-stage.vercel.app" },
}));
assert.equal(crossOrigin.status, 403);
