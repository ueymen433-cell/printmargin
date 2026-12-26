# PrintMargin

**Price with confidence.** A dependency-free, offline-first profit planner for print-on-demand sellers. Estimate per-order profit, identify break-even prices, compare scenarios and export your calculations. No account, API credentials, or paid services needed.

## Quick start

Open `index.html` in a modern browser, or serve the folder:

```sh
python3 -m http.server 8000
```

Then visit http://localhost:8000. All calculations run locally. Saved scenarios use browser local storage. No external connections are made by the app.

## Features

- Product, quantity, discount, customer shipping and supplier costs
- Configurable payment, marketplace, advertising, listing and other fees
- Explicit supplier-to-sales currency conversion under your control
- Detailed breakdown, profit, margin, estimated break-even and desired-margin price
- Compare saved order scenarios in several currencies; CSV export includes all input assumptions
- Accessible, responsive English interface
- Reusable calculation engine with automated tests

## Assumptions and limits

This tool models a **single order**, not a payout or complete business ledger. Price, customer shipping, packaging, taxes, and fee fixed amounts are denominated in sales currency. Unit manufacturing costs and supplier order postage are converted using your FX multiplier. Listing fees are charged per item; adjust for your marketplace's actual renewal/listing policy. Percentage fees use item revenue after discount plus shipping collected; payment processing additionally includes buyer tax where applicable. Tax collected and remitted by the marketplace is not seller revenue. Fees are estimated and rounded separately to two decimal places; platforms may use different rounding. The default inputs are illustrative, not live Etsy or Printify rates. Verify your own rates, tax base, regional charges and refunds. Target prices are estimates using cent-level pricing and do not imply a guaranteed margin. Currency support currently uses two decimal places and the six common currencies in the app.

Example: a $35 item with $12 production and $8 supplier shipping yields $15 before any additional fees and taxes.

No financial, legal or tax advice. No relation to or endorsement by any marketplace.

## Development

Requires Node.js 20+ to run tests; no dependencies.

```sh
npm test
```

- `engine.js`: isolated pure calculation and CSV functions
- `app.js`: browser state and accessible controls
- `index.html` and `style.css`: responsive interface
- `tests/`: automated regression coverage

## Contributing

Real seller use cases, documented fee models, bug reports, accessibility improvements and translations are welcome. Please share fictional or anonymized examples only. See [CONTRIBUTING](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).

## 0.2 review guide

1. Choose an Etsy bank location first. Use the same listing, settlement and sales currency for these presets. Changing the currency alone clears flat fees. Choosing a preset updates currency, processing, transaction, regulatory and listing fields. Recheck other amounts and supplier FX after every change.
2. Enter your illustrative Printify production cost per unit and postage per order. FX is sales currency per supplier currency unit. No supplier feed or automatic conversion lookup is used.
3. Set a reserve for expected net return losses and an effective advertising rate, both as percentages of revenue. Enter seller-paid taxes per order separately. These are planning allowances. The model does not calculate tax obligations, VAT, ad caps, charge reversals or marketplace currency conversion fees automatically.
4. Monthly sales = order revenue × planned orders. Monthly profit = order profit × planned orders less monthly overhead. Each scenario is independent. The item price estimates exclude overhead. N/A indicates the solver did not find a supported price. Fee rounding can shift the first viable cent. Check the result at the intended price.
5. Save variations and export before clearing browser data. Local file storage behavior varies across browsers. Source links access Etsy only when opened.

### Official Etsy sources reviewed 26 December 2026

- [Fees and taxes](https://help.etsy.com/hc/en-gb/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy) covers the 6.5% transaction fee and USD 0.20 listing charge. For other currencies supply a local equivalent. Unsuccessful listings and extra renewals may require separate overhead.
- [Payment processing](https://help.etsy.com/hc/en-gb/articles/115015628847-What-are-Payment-Processing-Fees-for-Selling-on-Etsy) and [regulatory fees](https://help.etsy.com/hc/en-gb/articles/1500011073202-What-is-a-Regulatory-Operating-Fee) inform the editable examples below. Rates may change.

| Bank location | Processing | Regulatory |
| --- | --- | --- |
| US | 3% + USD 0.25 | 0% |
| UK | 4% + GBP 0.20 | 0.48% |
| Germany | 4% + EUR 0.30 | 0% |
| Türkiye | 6.5% + TRY 14 | 1.67% |
| Canada domestic or US / other | 3% / 4% + CAD 0.25 | 0.50% |
| Australia domestic / international | 3% / 4% + AUD 0.25 | 0% |

### Import format

Use [sample.csv](sample.csv) or an exported template. Only anonymous product labels and numeric assumptions belong here. This is a planner schema, not a raw Printify order export. Use UTF-8 with comma separators, decimal points and one record per line. Double embedded quotes in quoted labels. No controls, spreadsheet formula prefixes or extra columns. Each file is limited to 512 KiB and each line to 4096 characters. Invalid batches are rejected as a whole. Up to 200 rows may be stored.

Required columns are name, currency, price, unitCost and supplierShipping. Outside USD also include paymentRate, paymentFixed, regulatoryRate and listingFee. Other omitted assumptions come from engine.js defaults, including quantity 1, FX 1, 30 orders per month and 20% desired margin. Never leave numeric cells blank. An export includes all fields and derived values. Import recalculates derived values. Legacy non-USD CSVs need a regulatoryRate column. Save creates a separate row after editing a loaded scenario.
