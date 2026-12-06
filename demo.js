#!/usr/bin/env node
// One-line demo:  node demo.js
// Optional:       node demo.js --paid 6000 --corrected 4200
//                 node demo.js --pin 00-000-00-00-00-0-00-001

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeCredits,
  normalizePin,
  overpaidFromAmounts,
  usd,
} from "./lib/credits.js";

const root = dirname(fileURLToPath(import.meta.url));
const samples = JSON.parse(
  readFileSync(join(root, "data", "samples.json"), "utf8")
);

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  printHelp();
  process.exit(0);
}

if (args.paid != null || args.corrected != null) {
  try {
    const result = overpaidFromAmounts(args.paid, args.corrected);
    console.log("Manual calculation (no parcel record)");
    console.log("  Original payment: " + usd(result.originalPaid));
    console.log("  Corrected tax:    " + usd(result.correctedTax));
    console.log("  Overpaid:         " + usd(result.overpaid));
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

const failures = runSelfChecks(samples.parcels);
if (failures.length) {
  console.error("Self-check failed:");
  for (const line of failures) console.error("  - " + line);
  process.exit(1);
}

const parcels = filterParcels(samples.parcels, args.pin);
if (!parcels.length) {
  console.error("No sample parcel matched that PIN. Demo PINs are:");
  for (const p of samples.parcels) console.error("  " + p.pin + "  " + p.label);
  process.exit(1);
}

console.log("Jackson County Taxpayer Credit Lookup — unofficial demo");
console.log(samples.disclaimer);
console.log("");

for (const parcel of parcels) {
  printParcel(parcel, computeCredits(parcel));
}

console.log("Self-check: " + samples.parcels.length + " sample parcels passed.");
console.log("For the local page, run:  node server.js");

function parseArgs(argv) {
  const out = { help: false, paid: null, corrected: null, pin: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") out.help = true;
    else if (a === "--paid") out.paid = argv[++i];
    else if (a === "--corrected") out.corrected = argv[++i];
    else if (a === "--pin") out.pin = argv[++i];
    else if (a.startsWith("--")) {
      console.error("Unknown option: " + a);
      out.help = true;
    }
  }
  return out;
}

function printHelp() {
  console.log(`Usage:
  node demo.js
  node demo.js --pin 00-000-00-00-00-0-00-001
  node demo.js --paid 6000 --corrected 4200

Prints the credit math for the synthetic sample parcels and runs a self-check.
This demo does not call the county, and it does not look up real accounts.`);
}

function filterParcels(parcels, pinArg) {
  if (!pinArg) return parcels;
  const pin = normalizePin(pinArg) || String(pinArg).trim();
  return parcels.filter((p) => p.pin === pin);
}

function printParcel(parcel, credits) {
  console.log("─".repeat(64));
  console.log(parcel.label);
  console.log("PIN " + parcel.pin + "  ·  " + parcel.propertyClass);
  console.log(parcel.note);
  if (credits.valueCheck) {
    const v = credits.valueCheck;
    console.log(
      "2022 assessed " +
        usd(v.assessed2022).replace(".00", "") +
        "  →  2023 assessed " +
        usd(v.assessed2023).replace(".00", "") +
        "  (" +
        (v.percent > 0 ? "+" : "") +
        v.percent +
        "%, cap is 15%)"
    );
  }
  console.log("");
  console.log("  Year    Original paid    Corrected tax        Overpaid");
  for (const y of credits.rollback.years) {
    if (!y.found) {
      console.log(
        "  " +
          y.year +
          "    " +
          pad("--") +
          "    " +
          pad("--") +
          "    " +
          pad(usd(0)) +
          (y.reason ? "  " + y.reason : "")
      );
    } else {
      console.log(
        "  " +
          y.year +
          "    " +
          pad(usd(y.originalPaid)) +
          "    " +
          pad(usd(y.correctedTax)) +
          "    " +
          pad(usd(y.overpaid))
      );
    }
  }
  console.log("  Total rollback credit: " + usd(credits.rollback.total));
  if (credits.rollback.total > 0) {
    const parts = credits.rollback.schedule
      .map((s) => usd(s.amount) + " on the " + s.year + " bill")
      .join(", ");
    console.log("  Schedule: " + parts);
    if (credits.rollback.posted2026) {
      console.log(
        "  2026 installment posted: " + usd(credits.rollback.posted2026.amount)
      );
    } else {
      console.log("  2026 installment has not posted yet.");
    }
  }
  console.log("  2026 Senior Tax Credit: " + usd(credits.senior.credit2026));
  console.log("  2026 bill-credit total: " + usd(credits.bill2026.total));
  console.log("");
}

function pad(s) {
  return String(s).padStart(14, " ");
}

function runSelfChecks(parcels) {
  const failures = [];
  if (normalizePin("00-000-00-00-00-0-00-001") !== "00-000-00-00-00-0-00-001") {
    failures.push("normalizePin did not accept a 17-digit sample PIN");
  }
  if (normalizePin("Jane Taxpayer") !== null) {
    failures.push("normalizePin should reject a name");
  }
  if (normalizePin("100 Example Street") !== null) {
    failures.push("normalizePin should reject an address");
  }
  const manual = overpaidFromAmounts(6000, 4200);
  if (manual.overpaid !== 1800) {
    failures.push("manual overpaid expected 1800, got " + manual.overpaid);
  }
  for (const parcel of parcels) {
    const got = computeCredits(parcel);
    const exp = parcel.expected;
    const y23 = got.rollback.years.find((y) => y.year === 2023);
    const y24 = got.rollback.years.find((y) => y.year === 2024);
    const checks = [
      ["overpaid2023", y23 && y23.overpaid, exp.overpaid2023],
      ["overpaid2024", y24 && y24.overpaid, exp.overpaid2024],
      ["rollbackTotal", got.rollback.total, exp.rollbackTotal],
      ["perYear", got.rollback.perYear, exp.perYear],
      ["senior2026", got.senior.credit2026, exp.senior2026],
      ["bill2026Total", got.bill2026.total, exp.bill2026Total],
    ];
    for (const [name, actual, expected] of checks) {
      if (actual !== expected) {
        failures.push(
          parcel.id + " " + name + ": expected " + expected + ", got " + actual
        );
      }
    }
    if (got.valueCheck && got.valueCheck.percent !== exp.percentIncrease) {
      failures.push(
        parcel.id +
          " percentIncrease: expected " +
          exp.percentIncrease +
          ", got " +
          got.valueCheck.percent
      );
    }
    for (const flag of exp.flags || []) {
      if (!got.flags.includes(flag)) {
        failures.push(parcel.id + " missing flag " + flag + "; got " + got.flags.join(","));
      }
    }
  }
  return failures;
}
