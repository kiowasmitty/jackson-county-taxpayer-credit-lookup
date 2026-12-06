// Credit math for the unofficial Jackson County Taxpayer Credit Lookup demo.
// Deterministic. No network calls. No personal data.
//
// In the Collector's Payment History, a rolled-back year is typically recorded as:
//   original payment  (negative amount, receipt R)
//   reversal          (positive amount, same receipt R)
//   re-applied tax    (negative amount, a later receipt)  = corrected tax
//
// This module pairs each positive line with a negative of the same amount and
// the same receipt. Those positives are the original amount paid. Remaining
// unused negative lines are the corrected tax. Overpaid = original − corrected.
// The 2023 + 2024 overpayment is credited in three equal parts on the
// 2026, 2027, and 2028 bills. A Senior Tax Credit, if present on the
// exemptions record, is a separate line on the 2026 bill.

export const ROLLBACK_YEARS = [2023, 2024];
export const CREDIT_YEARS = [2026, 2027, 2028];
export const ASSESSMENT_CAP_PERCENT = 15;

export const round2 = (n) => Math.round(n * 100) / 100;

export const toNum = (s) => {
  if (s == null) return null;
  const n = parseFloat(String(s).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : null;
};

export const usd = (n) =>
  "$" + Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// Real-estate parcel numbers: 17 digits, shown as 00-000-00-00-00-0-00-000.
// Letters are rejected so a name or street address cannot be used as a lookup.
export function normalizePin(raw) {
  const text = String(raw || "");
  const digits = text.replace(/\D/g, "");
  if (digits.length !== 17 || /[a-z]/i.test(text)) return null;
  const groups = [2, 3, 2, 2, 2, 1, 2, 3];
  const parts = [];
  let i = 0;
  for (const n of groups) {
    parts.push(digits.slice(i, i + n));
    i += n;
  }
  return parts.join("-");
}

function paymentRows(record) {
  return (record.history || []).map((r) => ({
    year: parseInt(r.TaxYear, 10),
    receipt: String(r.ReceiptNumber || "").trim(),
    amount: round2(toNum(r.Amount) || 0),
    date: String(r.EffPayDate || "").split(" ")[0],
  }));
}

function rollbackForYear(rows, year) {
  const yr = rows.filter((r) => r.year === year);
  const used = new Set();
  let originalPaid = 0;
  yr.forEach((pos, i) => {
    if (pos.amount <= 0) return;
    const j = yr.findIndex(
      (neg, k) =>
        !used.has(k) &&
        k !== i &&
        neg.amount < 0 &&
        Math.abs(neg.amount + pos.amount) < 0.005 &&
        neg.receipt === pos.receipt
    );
    if (j >= 0) {
      used.add(i);
      used.add(j);
      originalPaid += pos.amount;
    }
  });
  const corrected = yr
    .filter((r, k) => !used.has(k) && r.amount < 0)
    .reduce((s, r) => s - r.amount, 0);
  const found = originalPaid > 0;
  let reason = null;
  if (!yr.length) reason = "No " + year + " payment is on record for this parcel.";
  else if (!found) reason = "The " + year + " payment was not adjusted.";
  return {
    year,
    found,
    originalPaid: found ? round2(originalPaid) : null,
    correctedTax: found ? round2(corrected) : null,
    overpaid: found ? round2(Math.max(0, originalPaid - corrected)) : 0,
    reason,
  };
}

function seniorCredit(record, year) {
  const row = (record.exemptions || []).find((e) => /senior/i.test(e.Descr || ""));
  const col = record.yearCols && record.yearCols[String(year)];
  if (!row || !col) return 0;
  return round2(toNum(row[col]) || 0);
}

function valueCheck(record) {
  const a22 = record.assessed && record.assessed["2022"];
  const a23 = record.assessed && record.assessed["2023"];
  if (!a22 || !a23) return null;
  const pct = Math.round(1000 * (a23 / a22 - 1)) / 10;
  return {
    assessed2022: a22,
    assessed2023: a23,
    percent: pct,
    overCap: pct > ASSESSMENT_CAP_PERCENT,
    cap2023Assessed: Math.round(a22 * (1 + ASSESSMENT_CAP_PERCENT / 100)),
  };
}

export function computeCredits(record) {
  const rows = paymentRows(record);
  const years = ROLLBACK_YEARS.map((year) => rollbackForYear(rows, year));
  const total = round2(years.reduce((s, y) => s + y.overpaid, 0));
  const perYear = round2(total / CREDIT_YEARS.length);

  const posted =
    perYear > 0
      ? rows.find(
          (r) => r.year === 2026 && r.amount < 0 && Math.abs(-r.amount - perYear) <= 1
        )
      : null;

  const senior2026 = seniorCredit(record, 2026);
  const senior2025 = seniorCredit(record, 2025);
  const rollback2026 = posted ? round2(-posted.amount) : perYear;

  const flags = [];
  if (!years.some((y) => y.found)) flags.push("NO_ROLLBACK");
  else if (!years.every((y) => y.found)) flags.push("ONE_YEAR_ONLY");
  if (years.some((y) => !rows.some((r) => r.year === y.year))) {
    flags.push("NO_PAYMENT_ON_RECORD");
  }
  if (perYear > 0 && !posted) flags.push("NOT_POSTED_YET");
  if (perYear > 0 && posted) flags.push("POSTED");
  if (!senior2026) flags.push("NO_SENIOR_2026");

  const check = valueCheck(record);
  if (check) {
    const paidBoth = ROLLBACK_YEARS.every((y) =>
      rows.some((r) => r.year === y && r.amount < 0)
    );
    if (total === 0 && check.overCap && paidBoth) flags.push("MISSING_ROLLBACK_POSSIBLE");
    if (total === 0 && !check.overCap) flags.push("WITHIN_CAP");
  }

  return {
    rollback: {
      years,
      total,
      perYear,
      schedule: CREDIT_YEARS.map((y) => ({
        year: y,
        amount: y === 2026 ? rollback2026 : perYear,
      })),
      posted2026: posted
        ? { amount: round2(-posted.amount), date: posted.date }
        : null,
    },
    senior: { credit2026: senior2026, credit2025: senior2025 },
    bill2026: {
      rollback: rollback2026,
      senior: senior2026,
      total: round2(rollback2026 + senior2026),
    },
    valueCheck: check,
    flags,
  };
}

// Manual path: no parcel record, just the two numbers from a tax bill.
export function overpaidFromAmounts(originalPaid, correctedTax) {
  const original = toNum(originalPaid);
  const corrected = toNum(correctedTax);
  if (original == null || corrected == null) {
    throw new Error("Enter both the original payment and the corrected tax.");
  }
  const overpaid = round2(Math.max(0, original - corrected));
  return {
    originalPaid: round2(original),
    correctedTax: round2(corrected),
    overpaid,
  };
}
