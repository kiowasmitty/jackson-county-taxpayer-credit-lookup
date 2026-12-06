#!/usr/bin/env node
// Local page for the synthetic samples. No county calls. No live lookups.
//   node server.js

import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { computeCredits, normalizePin } from "./lib/credits.js";

const root = dirname(fileURLToPath(import.meta.url));
const publicDir = join(root, "public");
const samples = JSON.parse(
  readFileSync(join(root, "data", "samples.json"), "utf8")
);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const PORT = Number(process.env.PORT) || 8787;

const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  try {
    if (req.method === "GET" && url.pathname === "/api/samples") {
      return json(res, {
        disclaimer: samples.disclaimer,
        parcels: samples.parcels.map(publicParcel),
      });
    }
    if (req.method === "GET" && url.pathname === "/api/lookup") {
      const pin = normalizePin(url.searchParams.get("pin") || "");
      const parcel = samples.parcels.find((p) => p.pin === pin);
      if (!parcel) {
        res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
        res.end(
          JSON.stringify({
            error:
              "This public demo only has synthetic sample parcels. It does not look up real county accounts.",
          })
        );
        return;
      }
      return json(res, publicParcel(parcel));
    }
    if (req.method !== "GET") {
      res.writeHead(405);
      res.end();
      return;
    }
    servePublic(res, url.pathname);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Server error");
    console.error(err);
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Taxpayer Credit Lookup demo at http://127.0.0.1:" + PORT + "/");
  console.log("Synthetic samples only. No county lookups.");
});

function publicParcel(parcel) {
  const { expected, ...rest } = parcel;
  return { ...rest, credits: computeCredits(parcel) };
}

function json(res, body) {
  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function servePublic(res, pathname) {
  const rel = pathname === "/" ? "/index.html" : pathname;
  const dest = normalize(join(publicDir, rel));
  if (!dest.startsWith(publicDir)) {
    res.writeHead(403);
    res.end();
    return;
  }
  try {
    if (!statSync(dest).isFile()) throw new Error("not a file");
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  const type = TYPES[extname(dest)] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": type });
  res.end(readFileSync(dest));
}
