# Jackson County Taxpayer Credit Lookup (Unofficial)

A small, offline demo that shows how Jackson County, Missouri 2023/2024 assessment **rollback credits** and the **2026 Senior Tax Credit** are figured from a payment record.

This is a public showcase. It ships only synthetic sample parcels. It does not look up real accounts, and it is not an official Jackson County or Collector website. Confirm every figure on the official record before relying on it.

Suggested GitHub path after you create the remote (not created yet):

```text
https://github.com/[[SEAN: GitHub username]]/jackson-county-taxpayer-credit-lookup
```

## What it is

Enter — or, in this demo, select — a 17-digit parcel number and the tool reconstructs:

1. The 2023 rollback credit (original payment minus corrected tax)
2. The 2024 rollback credit, the same way
3. The three-year schedule that applies that total to the 2026, 2027, and 2028 bills
4. Any 2026 Senior Tax Credit listed on the exemptions record
5. Whether the 2023 assessed value rose more than the 15% cap

A 17-digit PIN is the only lookup key. Names and street addresses are rejected on purpose.

The production idea behind this demo is a public helper on a legislator site: a taxpayer can check whether a rollback or senior credit appears to be on their record. This repository is the open, public-safe version of that work. It runs entirely from sample data so no real taxpayer record is published.

## The problem

Property tax is a large, recurring bill, and the rules after a reassessment are easy to miss. Many people never find out whether a cap, a rollback, or a senior credit applies to them.

Countywide scale (research in progress; do not treat the marker as a figure):

[[PENNY: property tax collected / appeal rate figures]]

The builder's record on taxpayer refunds (verification in progress; do not treat the marker as a figure):

[[DON: Sean's verified taxpayer-refund record]]

Until those figures are filled in, this README does not invent collection totals, appeal rates, or refund amounts.

## How Grok / Grok Bot was used

This demo was built by a team of Grok Bots. The bots researched the Collector's public payment-history pattern and the 15% assessment cap, drafted the credit formula from that record, and packaged a runnable open-source showcase so other people can inspect the math.

The same Grok Bot team supports the builder's broader public work: research, legislative drafting (including budget ordinances checked against the County Code and Missouri statutes), and outreach. The bots live on their own computers and do real work — gathering sources, writing drafts, and checking figures — rather than only answering chat prompts.

## How to run

Requires [Node.js](https://nodejs.org/) 18 or later. No packages to install.

```bash
node demo.js
```

That one command prints the three synthetic sample parcels, including the “show the math” table, and runs a self-check of the formula.

Other useful commands:

```bash
node demo.js --pin 00-000-00-00-00-0-00-001
node demo.js --paid 6000 --corrected 4200
node server.js
```

`node server.js` serves a local page at http://127.0.0.1:8787/ with the same samples and a manual calculator. The server does not call the county and will not look up a PIN that is not in `data/samples.json`.

### The formula

In Payment History, a rolled-back year is typically recorded as:

- original payment (negative), receipt R
- reversal (positive), same receipt R
- re-applied amount (negative, a later receipt) = corrected tax

The code pairs each positive line with a negative of the same amount and the same receipt. Those positives are the original amount paid. Remaining unused negative lines are the corrected tax.

```text
overpaid = original payment − corrected tax
```

It does not average Payment History rows. The 2023 + 2024 overpayment is credited in three equal parts on the 2026, 2027, and 2028 bills. A Senior Tax Credit, if present, is a separate line.

### Sample parcels

| PIN | What it shows |
|---|---|
| `00-000-00-00-00-0-00-001` | Rollback plus a Senior Tax Credit; 2026 installment posted |
| `00-000-00-00-00-0-00-002` | Rollback calculated, installment not posted yet |
| `00-000-00-00-00-0-00-003` | 12% assessment increase, within the 15% cap, no rollback |

These PINs, amounts, and receipts are invented. They do not identify a real property or person.

Official starting points, for comparison with a real bill:

- [Collector tax search](https://mo-jackson.publicaccessnow.com/Collector/TaxSearch.aspx)
- [Senior Tax Credit program](https://jacksongov.org/seniortaxcredit)
- [Assessment property search](https://publicaccess.jacksongov.org/search/commonsearch.aspx?mode=realprop)

## About the builder

Sean Smith is the Jackson County, Missouri Legislator for the 6th District, in Lee's Summit. His public work includes property-tax accountability, budget oversight, and constituent help with county tax records.

[[DON: Sean's verified taxpayer-refund record]]

## License

MIT. See [LICENSE](LICENSE).

## Disclaimer

Independent unofficial helper. Not affiliated with Jackson County, the Jackson County Collector, or the vendors that host the public tax sites. This demo does not file appeals or claims, and it does not give legal advice. Official records control if anything here disagrees with them.
