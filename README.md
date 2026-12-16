# Campus & Key — College-town home sales

A responsive real estate research dashboard for comparing completed home sales across college towns. Built with plain HTML, CSS, and JavaScript, with no framework, package installation, external fonts, analytics, or API keys.

[Open Campus & Key](https://derrickcky.github.io/campus-and-key/) · [Public repository](https://github.com/Derrickcky/campus-and-key)

The project examines 35,442 transactions across 18 city and state pairs and 11 campus areas. The five original copies in [data/](data/) share the name `college_town_home_sales` with extensions `.csv`, `.xlsx`, `.sqlite`, `.duckdb` and `.parquet`. They represent the same listings. [Source definitions](docs/data_description_sheet.md) and [SHA-256 records](scripts/original_checksums.json) document the release.

OpenAI Codex assisted with implementation and browser testing. This final design session used Codex based on GPT-6. Earlier sessions require separate model confirmation from their original records.

### Research guide

| Question | What the chart answers |
| --- | --- |
| Q1 | Which city has the highest median valid sale price? |
| Q2 | Which city has the largest percentage gap between mean and median across all sales? |
| Q3 | How do city mean-price ranks move when the valid range is applied? |
| Q4 | Which campus medians rose or fell from 2024 to 2025? |
| Q5 | Which campuses have the shortest and longest median times to contract? |
| Q6 | Where are eligible annual taxes highest and lowest relative to total sale prices? |
| Q7 | Which city has the lowest median for an exact bedroom count, and how many homes sold? |
| Q8 | Which city has the shortest median time to contract in an inclusive price range? |
| Q9 | Which months tie for peak dated sales for a city and year? |
| Q10 | How many homes meet the campus, budget and bedroom criteria, and what is their median distance? |

The ten explorer features cover global filters and KPIs, a selectable local map, synchronized distance sliders and numeric fields, four basement states, shareable filter URLs, paired city comparisons, keyboard-sortable results, responsive layouts, saved light and dark themes, and data and methods. Insights covers the Athens outlier (P1) and the author's experience using a coding agent (P2).

## Design round three · Final polish and quality assurance

[Round one](https://github.com/Derrickcky/campus-and-key/pull/4) established the visual identity. [Round two](https://github.com/Derrickcky/campus-and-key/pull/5) refined charts and interactions. [Round three](https://github.com/Derrickcky/campus-and-key/pull/6) builds separately on `1d94f0e`. See the [paired screenshots](docs/review/design-three/README.md).

- The dashboard checks the bundled release before rendering. Missing files, malformed records or missing comparison groups show recovery links at all ten questions. Retry reloads the same URL. P2 and Methods stay available. A missing map outline leaves city selection available.
- Invalid ranges identify the affected fields. Reset filters restores the default view and keyboard focus. Zero results remain distinct from unavailable data.
- On small screens, header and question links have taller targets, fields use larger text, and numbered map controls have more space.

Run `python scripts/test_edge.py` with the same `REPORT_URL` and Chromium setup as the [other browser suites](scripts/README.md). It intercepts browser requests without editing the source data. The release checks in `assets/availability.js` are specific to this bundled snapshot, including map locations and required comparison years. Recheck them if replacing the dataset.

## Review the website

Select **Analysis** in the header and use the Q1–Q10 links to jump to each analysis. Q1–Q6 stay fixed. Q7–Q10 each have independent inputs. Green highlights the reported results, including ties. Q3 highlights changed ranks and Q10 marks the median interval.

You can also open `index.html` directly in a browser: the prepared summaries are loaded from a local JavaScript file, so no server or tools are required. Keep `index.html` beside its `assets/`, `docs/`, and `data/` folders.

## Design round two · Visualization and interaction

[Paired chart, map, table and control screenshots](docs/review/design-two/README.md)

The ten report charts have labeled scales. Ordinary bars start at zero. Changes in price and rank share a centered zero with equal spacing for positive and negative values. Ticks adjust to the current sample. Text identifies tied leaders, declines, rank movements and the Q10 median interval.

Hover, tap or focus a chart value to inspect it. Tab enters a chart once. Arrow keys move between values, Home and End jump to either end, Enter or Space shows the details, and Escape dismisses them. City buttons retain keyboard focus when the view updates. Table headings announce the next sort action and the text above the table reports the current order.

The presentation layer lives in `assets/interaction.js` and `assets/interaction.css`. It uses the existing report values and adds no external service or runtime library.

## Design round one · Visual identity

[Before and after screenshots in both themes](docs/review/design-one/README.md)

The header links to the overview, map, comparison, analysis, insights and methods. Summary cards appear above the filter controls. On narrow screens Q9 uses horizontal bars to keep all twelve month labels readable. The campus drawing, house-and-key mark and metric icons are original SVG artwork for Campus & Key.

Inter and Source Serif 4 are local Latin variable WOFF2 files from Fontsource 5.3.2. See the [Inter license](assets/fonts/inter-LICENSE.txt) and [Source Serif 4 license](assets/fonts/source-serif-4-LICENSE.txt), both SIL OFL 1.1. No external font requests are made.

## Round two · interactive market explorer

[Filtered desktop](docs/review/desktop.png) · [Dark mode](docs/review/dark.png) · [Mobile map](docs/review/mobile.png) · [Mobile comparison](docs/review/comparison.png) · [Mobile table](docs/review/table.png)

- Select a city on the map, in the dropdown, on a bar or in the table. Select the same map button again to clear the city. The KPI cards show matches, median price, median time to contract and campuses represented. The smaller total includes all 35,442 records.
- Refine by closing year, exact bedrooms, inclusive price limits, basement and straight-line miles to campus. Both distance handles and number fields use tenths of a mile. Basement values 1, 0 and missing correspond to Yes, No and Unknown. Any includes all three.
- Copy link shares the eight global settings via city, year, beds, basement, low, high, near and far query parameters. Reset view restores the full valid-price sample. Theme is saved locally. Comparison choices, sorting and the independent report questions stay separate from the link.
- Compare two cities under the same non-city filters. The chart, table and CSV retain all cities, with the selected city highlighted on screen. Sort the table using any column heading with a click, Enter or Space. The download follows the table order. Small screens show rows as cards and use a numbered map key.
- Map dots use the separate median latitude and longitude of all transactions per city and state. Labels are offset for nearby towns. The locally bundled state boundaries come from [US Atlas 3.0.1](https://github.com/topojson/us-atlas) based on Census Bureau geography. See the [license](docs/us-atlas-license.txt). No tile service or API key is needed.

## Round three · Insights

Select **Insights** in the header or visit `#insights` after Q10. [Desktop view](docs/review/insights-light.png) · [Mobile dark mode](docs/review/insights-dark.png)

P1 compares Athens, GA across all sales, removal of its single largest sale, and the inclusive price rule applied to every city. The chart and table use the original listing sample, independent of dashboard settings. Removing the $81,510,000 record alone moves Athens from ninth to eleventh by mean price. The median stays at $370,000. The chart uses a zero baseline and the mean difference is calculated before rounding.

P2 reflects on using Codex for interactive analysis and website development, checking results independently with pandas and SQL, and manually triggering a new GitHub Actions workflow after a publishing failure.

`scripts/test_insights.py` compares the browser results to read-only SQLite queries and Python medians. It checks the prose lengths, navigation, filter independence and responsive layouts in both themes.

## Findings verified against the dataset

- 35,442 completed-sale rows, across 18 cities, 11 states, and 11 nearest-campus areas.
- $410,000 pooled median sale price, using 35,371 qualifying prices.
- 11 days median listing-to-contract time, using 28,028 valid-price sales with complete date pairs.
- Davis, CA has the highest city median ($889,000); Urbana, IL has the lowest ($229,900), a $659,100 gap.
- Recorded closing dates range from March 27, 2023 to March 25, 2026. Six missing closing dates are retained in sale and price counts.

## Data notes and definitions

The five original `data/college_town_home_sales.*` files are unchanged. `scripts/build_data.py` reads the CSV as strings (preserving ZIP, FIPS and parcel identifiers), computes summaries and writes `assets/data.js` and `assets/sales.js`. The browser renders that generated file, so it does not download the large raw CSV on every visit. If the dataset or calculation rules change, the agent must regenerate this file; it is a fixed snapshot, not a live feed.

Total sales counts every row. `listing_id` must be unique; the build stops if duplicates appear. Repeated addresses are never deduplicated.

Prices from $10,000 through $5,000,000 qualify, excluding 40 lower and 31 higher records. Q2 and Q9 include every price. Q3 ranks means in both scopes with the highest first and equal means sharing rank. A median is the middle sorted price, or the mean of the two middle values for an even sample. The pooled median uses individual sales, not an average of city medians. The report displays fractional dollar amounts to cents; day medians retain fractional values.

Days on market is contract date minus list date in calendar days, requiring two valid ISO dates and a qualifying price. Zero-day intervals are retained. Missing dates are not zero. Timing has its own sample size. Missingness is not random: off-market and new-construction sales are less represented, so timing comparisons can be biased. No values are imputed.

Cities are grouped by city and state. Campus coverage counts distinct nearest-campus assignments from the coordinates, not city labels. Q10 uses straight-line miles. Missing distances are excluded only from the median and histogram. Avoid interpreting sample differences as causal effects or citywide population estimates; comparisons do not control for home size, age, or neighborhood, and sample sizes vary.

`home_type` is unreliable and is not analyzed. Zero/missing living areas, extreme lot sizes, bathroom counts and assessed values are not used in metrics. Q6 divides total positive tax by total price for the same sales, requiring tax below 10% of price. The site documents all five warning areas from the original description sheet.

## Validation

`scripts/verify_data.py` opens the supplied SQLite file read-only and independently checks every summary for the overall dataset and all 18 city groups: counts, median price, eligible price sample, exclusion count, median timing, timing sample, high-price count, missing closing dates, date bounds, campus and state coverage. It checks five SHA-256 hashes from the original download. All checks passed.

`scripts/test_report.py` uses pandas and Playwright to compare rendered charts to SQLite results and test dashboard interactions. `scripts/test_explorer.py` checks the interactive features against SQLite in Chromium, including link restoration, pointer dragging, keyboard sorting and mobile layouts. See [verification instructions](scripts/README.md).

## GitHub Pages

The existing workflow publishes the repository root when main is pushed. All runtime assets are local and relative. No build or server-side processing is required. Check the Pages run after merging. If an artifact conflict recurs, start a fresh workflow dispatch from main instead of retrying the failed job.

## Files and tools

- `index.html`: accessible dashboard structure and methodology.
- `assets/styles.css`: base styling, fallback fonts, keyboard focus and reduced-motion support.
- `assets/brand.css`, `assets/mark.svg` and `assets/fonts/` provide the visual identity.
- `assets/app.js`: view selection, chart/table rendering and CSV export.
- `assets/analysis.js` and `assets/sales.js` provide the ten charts and compact listing data.
- `assets/data.js`: calculated dataset summaries.
- `scripts/build_data.py`, `scripts/verify_data.py`: reproducible generation and independent validation (Python standard library only; development tools, not required to view or publish).
- `scripts/original_checksums.json`: original dataset integrity record.
- `AGENT_LOG.md`: AI-assisted development record.

Development used OpenAI Codex, Python CSV/statistics/hashlib/sqlite3, Node.js syntax checking, and a local browser preview. No third-party chart library is required. The student requested and approved the dashboard; Codex implemented and tested it. The student should review the finished website and log before submission.

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026. Values are as reported by the collection source, not verified against county records.
