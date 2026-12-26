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
