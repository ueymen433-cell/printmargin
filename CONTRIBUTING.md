# Contributing to PrintMargin

Thanks for helping independent sellers make better decisions.

1. Open an issue with the calculation, expected behavior, and reproducible anonymized inputs.
2. Fork the repository and create a focused branch.
3. Add or update tests. Run `npm test`.
4. Explain any changes to assumptions in the README and include screenshots for UI changes.
5. Submit a pull request; keep marketplace-specific claims verifiable.

Do not commit personal customer records, private shop data, marketplace credentials, API keys or payment information. Do not introduce telemetry or proprietary dependencies without prior discussion.

For changes to fees, link the official policy, record the access date and test local fixed amounts and percentage bases. Keep runtime assets offline. Use fictional data only.

For UI changes, check keyboard navigation and small screens. In an environment with Python Playwright and its Chromium installed, run `python tests/browser.py` from the project root. This opens index.html offline at three widths, exercises sales currency and fees, imports the sample, checks persistence and round-trips the download. Verify invalid files leave the table intact.
