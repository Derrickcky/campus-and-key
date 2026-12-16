# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-11-16: Obtain and inspect the starter

- **Asked:** "[https://github.com/uidfc-business-emerging-technologies/campustown-home-sales-starter](https://github.com/uidfc-business-emerging-technologies/campustown-home-sales-starter)"
- **Agent produced:** Downloaded and extracted the professor's main-branch ZIP into outputs/campustown-home-sales-starter-main. Read AGENTS.md, docs/data_description_sheet.md, the placeholder page, README.md and log instructions. Prepared a dashboard implementation proposal; no analysis or website code has been changed yet.
- **Checked or changed:** Confirmed all five original dataset formats are present. The agent initially attempted git clone, but the command failed because Apple's command-line developer tools are unavailable. Downloading the official repository ZIP succeeded instead. A later python3 inspection attempt hit the same developer-tools issue; no statistics were computed by that command. Any numbers in the proposal come from the data description, pending independent verification. No datasets were modified and nothing was deployed.

## 2026-11-16: Implement and verify the complete dashboard

- **Asked:**

> Yes, I approve your dashboard plan. Please proceed with the full implementation.
>
> Build the complete website using the original dataset and follow all instructions in AGENTS.md.
>
> Please handle the coding, calculations, charts, responsive design, documentation, and testing.
>
> Verify all statistics against the actual data, keep the five original dataset files unchanged, and update AGENT_LOG.md.
>
> Once finished, please provide a preview of the website and explain how I can review it.
>
> Do not deploy the website yet because I still need to create my GitHub account.

- **Agent produced:** Plain HTML/CSS/JavaScript Campus & Key dashboard with summary cards, all-city price comparison, city selection, sorting, detailed city table, contextual findings, CSV export, data methodology, responsive styling, and relative asset paths. Created a Python CSV summary generator and a separate read-only SQLite verifier. Completed README with review instructions, calculation rules, limitations, and future GitHub Pages steps. Kept the original workflow and all five datasets unchanged. Started only a loopback preview; nothing was deployed.
- **Checked or changed:** All metrics for the pooled dataset and each of 18 cities matched independent SQLite queries, including date ranges and sample sizes. Confirmed 35,442 rows, 35,438 qualifying prices, $410,000 median, and 11-day median from 28,042 histories. SHA-256 checks passed for all five original files. Node syntax check passed. In-browser city dropdown, chart selection, ascending order, reset, and CSV download passed. Inspected 1280px desktop and 390px mobile, with no page-level horizontal overflow. Browser reported no warnings/errors. Saved desktop/mobile preview screenshots outside the site folder.
- **A mistake and correction:** The agent initially assumed system git and python3 would run; both were Apple developer-tool shims and failed. This was caught in tool output, not by the student. The agent downloaded the official ZIP instead and located bundled Python/Node runtimes before calculating anything. The first stylesheet draft also contained an unnecessary empty CSS import; removed it before browser testing. No student review or student-detected mistake is claimed. The student still needs to inspect the final website and this log before submission.

## Q1–Q10 functional review

Implemented the approved analysis on feature/campus-analysis. Recalculated dashboard medians and timing under the inclusive price rule. Preserved every listing, the original files, city comparison, export and Pages workflow. Added static report data, four interactive questions, independent SQLite comparisons and browser regression tests. The four example defaults are three bedrooms, $200,000–$500,000, Athens in 2025, and Purdue with $400,000 and three or more bedrooms. Main remains unchanged pending review.

## Round two · interactive features

After approval, branched from the first release at 7c639e4. Added linked city, year, bedroom, basement, price and distance controls, shareable URL state, a local US Atlas map with median transaction coordinates and a two-city comparison. Updated the results table with keyboard sorting and mobile cards. Added persistent theme selection, expanded methods and captured review screenshots. The ten report calculations and original deployment workflow remain unchanged.

Validated city coordinates, summary data and all five original hashes independently. Chromium tests checked the original report plus the ten interactive requirements, including both slider handles, range endpoints, Unknown basement flags, clipboard restoration, empty results and desktop through 320px widths. The Madison example with three bedrooms, a reported basement, 2025 closings, $300,000–$550,000 and 2–5 miles returned 319 sales at a $400,000 median in both SQLite and the browser. Review is required before merging. The three design rounds remain pending.

## Round three · Insights

After plan approval and confirmation of the author's preferred workflow, added the Insights navigation link and two articles after Q10. P1 (202 words) compares three Athens samples using a chart and accessible table. The data guide flags extreme prices, but the reason for the largest recorded price is unknown. P2 (212 words) covers the author's preference for Codex during development and pandas and SQL during verification, including the author's manual deployment intervention. Author review of the reflection remains pending.

Scoped dashboard sorting to the interactive results table. On a local /campus-and-key/ path, the original report and explorer Chromium suites and the new Insights tests passed. SQLite and Python confirmed all three samples, means, medians and ranks. Verified the original file hashes and preserved the Pages workflow. Screenshots are in docs/review. No design round started.

## Design improvement round one · Visual design and branding

With approval, branched from 9ec8a95. Captured six baseline views. Added the original house-and-key logo, architectural scene and KPI icons, local Inter and Source Serif 4 fonts with their licenses, and coordinated green palettes for both modes. Moved the summary above the filters. Added section navigation and report badges, refined map and chart styling, and highlighted the author's approved preference in place. The personal reflection and data quality article text stayed identical.

The accessibility review caught a dark text override and map labels missing visible numbers. Both were corrected. The visual suite checked 13 widths in both modes, local resources, keyboard navigation and six axe-core scans. No automated violations remained in the scanned views. The report, explorer, insights and SQLite checks passed, including all five dataset hashes. Compare before and after at docs/review/design-one/README.md. No deployment or later design round is included.

## Design improvement round two · Data visualization and interaction polish

With approval, started from b1a995a on feature/design-round-two. Added unit labels, adaptive tick spacing, zero-centered scales for signed changes, text cues for winners and ties, and details on hover, focus and touch. Added arrow-key chart exploration, focus restoration after city selection, SVG sorting indicators with an announced sort state, clearer slider handles and range validation. Transitions follow reduced-motion preferences.

Compared rendered chart values, answers and Insights prose against the pre-change snapshot for default and alternate inputs. They matched. Corrected accessible chart naming, Escape behavior during keyboard scrolling and the desktop Q9 zero tick. All five Chromium suites passed under the local repository subpath. SQLite verification and all five original file hashes passed. The comparison gallery contains 16 pairs plus three interaction examples in docs/review/design-two. No deployment or subsequent design work is included.

## 2026-12-16 · Design improvement round three · Final polish and QA

> My highest priority is fixing the empty-dataset JavaScript errors that currently prevent nine analytical sections from rendering.

With approval, OpenAI Codex (GPT-6 for this session only) worked on feature/design-round-three from 1d94f0e. Earlier sessions' model names need confirmation from their own records.

Chromium reproduced two formatting errors and a report ending at Q1. Added release validation, ten navigable recovery panels, keyboard retry, map list fallback, specific filter guidance, reset with restored focus and larger mobile targets. Updated the README and saved four matched pairs in docs/review/design-three.

An initial empty-range test incorrectly assumed there were no sales at the price limits. SQLite showed four at $10,000 and two at $5,000,000. The test now asserts both counts and uses an exact $10,000.50 range for no matches.

All five existing Chromium suites and scripts/test_edge.py passed under the repository subpath. SQLite summaries and all five original hashes matched. The 161 captured answer, mark and prose strings matched the baseline, including the 202-word P1 and 212-word P2. No workflow or dataset edits. Awaiting review before merge and publication.
