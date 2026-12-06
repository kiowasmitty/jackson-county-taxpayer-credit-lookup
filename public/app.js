const flagsHelp = {
  POSTED: "The 2026 rollback installment has posted on this sample record.",
  NOT_POSTED_YET: "The 2026 rollback installment has not posted yet.",
  NO_SENIOR_2026: "No Senior Tax Credit is listed for 2026 on this sample.",
  NO_ROLLBACK: "No 2023/2024 rollback adjustment is on this sample record.",
  WITHIN_CAP: "The 2023 assessment increase is within the 15% cap.",
  MISSING_ROLLBACK_POSSIBLE:
    "The 2023 value rose more than 15%, but no rollback credit is on the record.",
  ONE_YEAR_ONLY: "A rollback adjustment appears for only one of the two years.",
  NO_PAYMENT_ON_RECORD: "A rollback year has no payment on the sample record.",
};

const money = (n) =>
  "$" +
  Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const $ = (id) => document.getElementById(id);

let samples = [];

async function init() {
  const res = await fetch("/api/samples");
  const data = await res.json();
  samples = data.parcels || [];
  $("disclaimer").textContent = data.disclaimer || "";
  const nav = $("samples");
  nav.innerHTML = "";
  samples.forEach((p, i) => {
    const btn = document.createElement("button");
    btn.className = i === 0 ? "" : "secondary";
    btn.textContent = p.label.split("—")[0].trim();
    btn.addEventListener("click", () => {
      nav.querySelectorAll("button").forEach((b) => (b.className = "secondary"));
      btn.className = "";
      render(p);
    });
    nav.appendChild(btn);
  });
  if (samples[0]) render(samples[0]);
  $("manual-form").addEventListener("submit", onManual);
}

function render(parcel) {
  const c = parcel.credits;
  const v = c.valueCheck;
  const flags = (c.flags || [])
    .map((f) => {
      const cls = ["NOT_POSTED_YET", "MISSING_ROLLBACK_POSSIBLE", "NO_ROLLBACK"].includes(f)
        ? "flag warn"
        : "flag";
      return `<span class="${cls}">${flagsHelp[f] || f}</span>`;
    })
    .join(" ");

  const rows = c.rollback.years
    .map((y) => {
      if (!y.found) {
        return `<tr><td>${y.year}</td><td class="num">—</td><td class="num">—</td><td class="num">${money(
          0
        )}</td></tr>`;
      }
      return `<tr><td>${y.year}</td><td class="num">${money(
        y.originalPaid
      )}</td><td class="num">${money(y.correctedTax)}</td><td class="num">${money(
        y.overpaid
      )}</td></tr>`;
    })
    .join("");

  const schedule = c.rollback.total
    ? c.rollback.schedule
        .map((s) => `${money(s.amount)} on the ${s.year} bill`)
        .join("; ")
    : "No rollback schedule.";

  $("result").innerHTML = `
    <h2>${escapeHtml(parcel.label)}</h2>
    <p class="note">PIN ${escapeHtml(parcel.pin)} · ${escapeHtml(parcel.propertyClass)}</p>
    <p>${escapeHtml(parcel.note)}</p>
    ${
      v
        ? `<p>Assessed value ${money(v.assessed2022).replace(
            ".00",
            ""
          )} (2022) → ${money(v.assessed2023).replace(".00", "")} (2023), a ${
            v.percent
          }% change. The cap is 15%. Under the cap, 2023 assessed would be ${money(
            v.cap2023Assessed
          ).replace(".00", "")}.</p>`
        : ""
    }
    <table>
      <thead>
        <tr><th>Year</th><th class="num">Original paid</th><th class="num">Corrected tax</th><th class="num">Overpaid</th></tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr class="total"><td>Rollback total</td><td></td><td></td><td class="num">${money(
          c.rollback.total
        )}</td></tr>
      </tfoot>
    </table>
    <p><strong>Schedule:</strong> ${escapeHtml(schedule)}</p>
    <p><strong>2026 Senior Tax Credit:</strong> ${money(c.senior.credit2026)}<br>
       <strong>2026 bill-credit total:</strong> ${money(c.bill2026.total)}</p>
    <p>${flags}</p>
  `;
  $("result").classList.remove("hidden");
}

function onManual(event) {
  event.preventDefault();
  const original = Number($("paid").value);
  const corrected = Number($("corrected").value);
  const out = $("manual-out");
  if (!Number.isFinite(original) || !Number.isFinite(corrected)) {
    out.textContent = "Enter both amounts as numbers.";
    return;
  }
  const overpaid = Math.max(0, Math.round((original - corrected) * 100) / 100);
  out.textContent =
    "Overpaid: " +
    money(overpaid) +
    " (original payment minus corrected tax). The official 2023+2024 total is credited in three equal parts on the 2026, 2027, and 2028 bills.";
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

init().catch((err) => {
  $("result").classList.remove("hidden");
  $("result").textContent =
    "Could not load the sample parcels. Start the demo with: node server.js";
  console.error(err);
});
