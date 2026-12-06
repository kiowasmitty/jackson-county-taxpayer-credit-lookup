# Jackson County Taxpayer Credit Lookup (Unofficial)

A small, offline demo that shows how Jackson County, Missouri 2023/2024 assessment **rollback credits** and the **2026 Senior Tax Credit** are figured from a payment record.

This is a public showcase. It ships only synthetic sample parcels. It does not look up real accounts, and it is not an official Jackson County or Collector website. Confirm every figure on the official record before relying on it.

Public repository: https://github.com/kiowasmitty/jackson-county-taxpayer-credit-lookup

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

Property tax is a large, recurring bill, and the rules after a reassessment are easy to miss. Jackson County's total property tax levy across all taxing jurisdictions was $1.60 billion in tax year 2025, up from $936 million in 2016 (Jackson County 2025 ACFR, p. 176; original amounts levied, not cash collected). Missouri generated over $11.1 billion in property tax in 2025 (State Tax Commission 80th Annual Report; the Commission does not say whether that figure is levied or collected), and the county has 302,321 parcels (STC certified parcel count, published October 2024) and about 240,000 residential parcels (Missouri State Auditor Report 2026-114). Most owners still do not appeal, except in the abnormal 2023 reassessment year, as the table shows. The National Taxpayers Union Foundation estimates that "typically fewer than 5%" of taxpayers appeal; that is NTUF's own estimate, not a measured national rate.

| Year | Appeals filed | Notes |
|---|---|---|
| 2023 | 54,625 | Abnormal reassessment year. The count is not split into residential and commercial (Missouri State Auditor Report 2026-037). |
| 2024 | 1,616 | Non-reassessment year; count as of the July 8 deadline (Kansas City Star, August 7, 2025). |
| 2025 | 5,816 residential | Mid-July snapshot, one day after the July 14 deadline. About 2.4% of ~240,000 residential parcels (derived: 5,816 / ~240,000; Star, August 7, 2025, and Auditor Report 2026-114). |

A court-approved class-action settlement is estimated at $225 million, mostly as credits on 2026–2028 bills, plus a $6 million special fund (KCTV, November 23, 2026). That is not cash already returned to taxpayers.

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

Sean Smith is the Jackson County, Missouri Legislator for the 6th District, in Lee's Summit. He was a principal author of the Legislature's response to the 2023 residential reassessment: sole sponsor of Resolutions 21360 and 21694, lead sponsor of Resolution 21380, and sole sponsor of Ordinance 6089, adopted 9–0 on July 6, 2026, which wrote a three-year credit into county law for taxes paid above the 15% cap in 2023 and 2024—an ordinance the later court-approved class-action settlement incorporates. That settlement is estimated at $225 million, mostly as credits on 2026–2028 bills, plus a $6 million special fund (KCTV, November 23, 2026); it is not cash already returned, and Smith was not a party to the lawsuit.

## Sources

Figures above are from public reports and news. Derived rates are labeled as derived.

- Jackson County, Annual Comprehensive Financial Report for the year ended December 31, 2025, Statistical Section, "Total Property Tax Levies and Collections," p. 176: https://www.jacksongov.org/files/sharedassets/public/v/1/departments/finance-amp-purchasing/2025-recommended-budget/2025-signed-final-report-and-financial-statements.pdf
- Missouri State Tax Commission, 80th Annual Report (2025), Recommendations to the Legislature (published May 2026): https://stc.mo.gov/wp-content/uploads/sites/5/2026/05/2025-Recommendations.pdf
- Missouri State Tax Commission, 2023 Certified Parcel Count (PDF created October 22, 2024): https://stc.mo.gov/wp-content/uploads/sites/5/2024/10/2023-2024-Certified-Parcel-Count.pdf
- Missouri State Auditor Report 2026-114, Citizens Summary (October 2026): https://auditor.mo.gov/AuditReport/ViewReport?report=2026114
- Missouri State Auditor Report 2026-037, "Jackson County Assessment Appeals Process" (April 2026): https://auditor.mo.gov/AuditReport/ViewReport?report=2026037
- Kansas City Star, August 7, 2025: https://www.kansascity.com/news/local/article311597423.html
- National Taxpayers Union Foundation, "Are You Paying Too Much in Taxes?" (undated page, accessed December 6, 2026): https://www.ntu.org/foundation/tax-page/are-you-paying-too-much-in-taxes
- KCTV, November 23, 2026, on the estimated $225 million settlement: https://www.kctv5.com/2026/11/23/judge-approves-225m-class-action-settlement-jackson-county-homeowners/
- Class Action Settlement Agreement, *Wheeler v. Beatty, et al.*, No. 2416-CV25478 (August 24, 2026): https://www.jacksoncountypropertytaxclassaction.com/documents/settlement-agreement.pdf
- Ordinance 6089 (sole sponsor, adopted July 6, 2026, 9–0), Legistar Matter 19460: https://jacksonco.legistar.com/LegislationDetail.aspx?ID=19460&GUID=2137CD2E-2FAA-445A-BCB0-F4D108A9C131
- Resolution 21360 (sole sponsor, adopted August 14, 2023), Legistar Matter 17201: https://jacksonco.legistar.com/LegislationDetail.aspx?ID=17201&GUID=13032BED-5120-4E82-9348-E606B1CD31E5
- Resolution 21380 (lead sponsor, adopted August 21, 2023), Legistar Matter 17249: https://jacksonco.legistar.com/LegislationDetail.aspx?ID=17249&GUID=DCCD2B8E-FADA-4095-927D-E5A3992B669F
- Resolution 21694 (sole sponsor, adopted August 19, 2024), Legistar Matter 18094: https://jacksonco.legistar.com/LegislationDetail.aspx?ID=18094&GUID=D2AE597A-7534-446B-AF3B-E8F9FCF90644

## What's next

This lookup is the public piece of a larger project. I'm building a residential parcel-monitoring and proactive appeal-assistance service. It watches a homeowner's assessed value each year, flags a likely over-assessment early, and helps the owner prepare and file an appeal before deadlines pass, so the low appeal rates shown above stop costing people money.

That platform is still in development, and its code lives in a separate private repository. Reviewers can get access on request: reach me on X at [@kiowasean](https://x.com/kiowasean).

## License

MIT. See [LICENSE](LICENSE).

## Disclaimer

Independent unofficial helper. Not affiliated with Jackson County, the Jackson County Collector, or the vendors that host the public tax sites. This demo does not file appeals or claims, and it does not give legal advice. Official records control if anything here disagrees with them.
