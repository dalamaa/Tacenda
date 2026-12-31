# UI Dimensions and Payment Workflow Reliability Acceptance

Date: 2026-12-31
Scope: final Pay usability correction; no wallet signature or transaction broadcast

## Implemented correction

- The application header and main workspace share responsive width bands:
  - `60vw` from 1280px upward.
  - `85vw` from 1024px through 1279px.
  - available width with 16px CSS margins below 1024px.
- Pay uses a 3:2 payment-form to connected-assets split with a 12px column gap.
- The payment review uses `75vw`, a `1120px` maximum width, `calc(100dvh - 48px)` maximum height and 16px outer padding.
- Review header and footer remain fixed while the center scrolls. The five summary fields share one row at desktop widths; the recipient address is a full-width row below.
- Gas Station and shared payment/Receive/Vault confirmation surfaces now use compact 12–13px content, bounded height and a scrollable body with persistent actions.
- A locked private payment now opens the existing saved-identity unlock path inside the Pay preparation modal. The payment draft, wallet context and preferences remain in place. Successful unlock returns to the same preparation boundary and automatically resumes read-only readiness/review; unlock failure or modal cancellation submits nothing.

## Retry gas reliability correction

The previous retry handoff used a nonce effect while the allocator was still holding the failed gas-eligibility state. A retry could therefore run against the excluded source plan or appear inert while an old review guard was active.

The correction now:

1. aborts the prior read-only gas request;
2. clears operation-scoped gas, authorization and reviewed-plan state;
3. waits for the allocator to rebuild the exact payment plan;
4. runs a fresh read-only review and gas check;
5. clears the failure on success and restores the review modal;
6. keeps the error actionable on a repeated failure; and
7. releases the retry/review guards on success, cancellation, stale completion and timeout.

The 45-second start timeout is fail-closed: it aborts the read-only operation, releases the guard and states that no transaction was submitted. Approval, burn, spending-cap and post-approval gas safeguards are unchanged.

## Browser measurements at 100% zoom

The following measurements came from an isolated headless Brave profile against the running local application. Existing Chrome/Brave profiles and browser storage were not opened or modified.

| Viewport | Workspace width | CSS left/right margin | Review width | Review max/actual height | Summary rows | Primary action | Horizontal overflow |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| 1280×800 | 768px | approximately 20% each side | 960px | 752px | 1 | visible | none |
| 1440×900 | 864px | 288px each | 1080px | 851px | 1 | visible | none |
| 1536×864 | 922px | 307px each | 1120px | 816px | 1 | visible | none |
| 360×800 | 313px | 16px CSS margins | 328px | 752px | 3 | visible | none |
| 390×844 | 343px | 16px CSS margins | 343px | 796px | 3 | visible | none |

The mobile right-side measurement includes the browser scrollbar gutter; the CSS content margins are 16px. The populated private review used the 1.200000 USDC payment draft with Base Sepolia and Ethereum Sepolia source rows, smallest-first 5% planning settings, private settlement and the requested merchant address. It was rendered in the isolated non-signing profile; it is layout evidence, not live wallet authorization or transaction evidence.

## Screenshots

Full-viewport screenshots captured at 100% browser zoom:

- Workspace: [1280×800](screenshots/ui-final-workspace-1280x800-100.png), [1440×900](screenshots/ui-final-workspace-1440x900-100.png), [1536×864](screenshots/ui-final-workspace-1536x864-100.png), [360×800](screenshots/ui-final-workspace-360x800-100.png), [390×844](screenshots/ui-final-workspace-390x844-100.png)
- Populated private review: [1280×800](screenshots/ui-final-pay-1280x800-100.png), [1440×900](screenshots/ui-final-pay-1440x900-100.png), [1536×864](screenshots/ui-final-pay-1536x864-100.png), [360×800](screenshots/ui-final-pay-360x800-100.png), [390×844](screenshots/ui-final-pay-390x844-100.png)

## Verification

- `npx tsc --noEmit` — pass.
- `git diff --check` — pass.
- `npm run test:ui-workflow --silent` — 11/11 pass.
- `npm run test:gas-retry --silent` — 4/4 pass.
- `npm run test:gas-preflight --silent` — 10/10 pass.
- `npm run test:pay --silent` — 6/6 pass.

The retry regression suite is source-level lifecycle coverage for failure, retry, repeated failure, eventual success, cancellation, timeout and stale-operation cleanup. A live gas-failure/retry interaction was not forced because that would require changing the customer browser state or wallet conditions.

## Remaining evidence boundary

The isolated browser render did not unlock the customer’s real Vault, request an OKX authorization, approve USDC, estimate a live customer burn or broadcast any transaction. The in-modal unlock continuation is implemented and covered by regression assertions, but successful continuation with the customer’s real passphrase remains an explicit browser acceptance step. No claim of live mobile wallet execution, physical-device portability or transaction completion is made by this document.
