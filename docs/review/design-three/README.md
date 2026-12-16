# Design round three review

Each pair uses Chromium at the same viewport and scroll target, starting from commit `1d94f0e`. The empty-data simulation replaces the sales response for that browser visit only.

| Scenario | Before | After |
| --- | --- | --- |
| Empty release · 1280 × 844. Previously rendering stopped at Q1. All ten headings and retry links now remain available. | ![One incomplete section](empty-before.png) | ![Navigable fallback panels](empty-after.png) |
| Reversed prices · 960 × 844. A specific price correction and reset action appear beside the filters. | ![Generic error](range-before.png) | ![Price guidance](range-after.png) |
| Mobile home · 390 × 844. Navigation targets have more vertical space. | ![Original navigation](mobile-before.png) | ![Taller navigation](mobile-after.png) |
| Dark map · 390 × 844. Numbered targets grow from 29 to 36 pixels, with 44-pixel list alternatives. | ![Earlier map](map-before.png) | ![Revised map](map-after.png) |
