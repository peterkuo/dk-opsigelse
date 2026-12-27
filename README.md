# DK Funktionær Notice

An offline-first notice period and lease termination calculator tailored for Denmark (**`DK` only**, `v001 · Beta`). Calculates employment notice under **Funktionærloven** and apartment move-out deadlines under **Lejeloven** 100% locally in your browser with zero uploads and zero external dependencies.

## Features

- **Funktionærloven (§ 2, § 2a, § 5)**:
  - **Employer termination**: Statutory 1, 3, 4, 5, or 6 months notice based on seniority at the expiry of the notice period ("med tillæg af opsigelsesvarslet", always ending on the last day of a calendar month).
  - **Next seniority threshold alert**: Shows the exact last notice date before your statutory notice jumps to the next bracket (e.g. 5 months, 2 years 9 months, 5 years 8 months, 8 years 7 months).
  - **Employee resignation (§ 2, stk. 6)**: Standard 1 month to month-end (with optional 2- or 3-month contractual extension).
  - **Special clauses**: Collapsible options for 14-day written probation (§ 2, stk. 5 within first 3 months) and the 120-day paid sick rule (§ 5, stk. 2).
  - **§ 2a severance pay**: Automatic 1-month (12+ years) or 3-month (17+ years) severance calculation at exit in integer øre.
- **Lejeloven (§ 171 / § 175 & § 11)**:
  - Standard 3-month apartment notice to the 1st of a month (plus 1-month single-room and 12-month landlord own-use options).
  - Optional § 11 14-day early key handover / refurbishment move-out date calculation.
  - **Job & apartment sync**: Automatically calculates the latest apartment notice deadline to avoid double rent when coordinating a job exit.
- **A4 print & offline HTML**: Clean `@media print` A4 summary sheet from any tab, plus standalone `offline.html` (`Ctrl+S` / `⌘S`).

## Languages

During the Beta phase, the interface supports **Danish (`da`)** and **English (`en`)**, falling back to English for other primary browser languages. All 18 localized titles are listed in `tools/directory-names.json`.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under `/dk-opsigelse/` with no URL parameters, fragments, or user input. Local previews, offline launches, and downloaded HTML files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

Written by **TaiOne**.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
