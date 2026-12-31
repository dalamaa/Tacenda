# UI usability correction evidence — 2026-12-31

## Scope

This checkpoint covers the focused Pay preparation/review usability correction.
Payment allocation, allowance sequencing, gas validation, Vault state and wallet
authorization boundaries were not changed.

## Implementation

- Preparation, Confirm readiness, Review payment, Retry gas check and Start
  payment now have operation-level guards, state-driven labels, disabled duplicate
  interaction and visible loading indicators.
- The Pay workspace and header use a centered `1120px` desktop content boundary.
- The preparation/review dialog uses a viewport-bounded container with a fixed
  header, scrollable content region and persistent action footer.
- Review summary fields use a compact five-column desktop row and a responsive
  mobile grid.
- Funding sources use aligned rows with available balance, contribution, fee and
  net settlement values.
- EVM network authorization details are grouped into side-by-side desktop cards,
  with exact approvals, confirmation counts, native reserves, deferred burn gas
  status and expandable raw technical values.

## Rendered browser evidence

Rendered with an isolated temporary Brave profile against the existing
`http://localhost:3001` development server. Existing Chrome/Brave profiles,
Vault storage, wallet credentials and encrypted backups were not opened or
changed.

| Capture | Result |
| --- | --- |
| 1440×900 desktop, 100% scale | Centered workspace; no document overflow |
| 1440×900 desktop, 80% page-scale check | Layout remained stable; no document overflow |
| 360×800 mobile | Responsive Pay layout; no document overflow; review footer visible |
| 390×844 mobile | Responsive Pay layout; no document overflow; review footer visible |
| 1120×900 review modal | Wide modal, compact summary, scroll region and persistent footer visible |

The 360px and 390px document scroll widths were 345px and 375px respectively,
which reflects the browser scrollbar gutter rather than content extending beyond
the viewport. No horizontal content overflow was observed.

Screenshots:

- [Pay — 1440px at 100%](screenshots/ui-polish-after-pay-1440-100.png)
- [Pay — 1440px at 80% page scale](screenshots/ui-polish-after-pay-1440-80.png)
- [Pay — 360px](screenshots/ui-polish-after-pay-360.png)
- [Pay — 390px](screenshots/ui-polish-after-pay-390.png)
- [Review modal — 1120px](screenshots/ui-polish-after-review-1120.png)
- [Review modal — 360px](screenshots/ui-polish-after-review-360.png)
- [Review modal — 390px](screenshots/ui-polish-after-review-390.png)

The review-modal captures use a temporary session draft only to render the
dialog structure. They do not represent a live wallet review, approval, burn or
payment execution. No before-modal screenshot was available in this session;
the earlier narrow/tall state is retained as the user-reported baseline rather
than recreated as evidence.

## Verification boundary

Passed:

- UI workflow regression: 9/9
- Gas preflight regression: 10/10
- Payment regression: 6/6
- TypeScript: passed
- `git diff --check`: passed
- Rendered layout checks at desktop and mobile sizes above

Not performed in this correction:

- No wallet signatures or transaction broadcasts
- No live Start payment interaction
- No physical-device interaction test
- Production build was not run because the existing user development server is
  actively listening on port 3001 (PID 32363); it was intentionally not stopped
  or disturbed.
