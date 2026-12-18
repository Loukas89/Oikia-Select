# Nikia Select — interactive demo

Open `/demo` from the navigation. This is a self-contained browser-local simulation, separate from the authenticated Supabase CRM at `/admin`.

## Five-minute walkthrough

1. Search for Γλυφάδα, adjust price/size/bedroom filters, open a listing and browse its photos.
2. Save a favorite. Submit interest using the prefilled fictional name and `visitor@example.com`.
3. Choose **Είσοδος στο demo CRM**, then **Έναρξη δοκιμαστικής συνεδρίας**. This switches roles in the simulation; it is not production authentication.
4. Open **Αιτήματα & επαφές**. Select the new enquiry, assign it to Σοφία Demo and change its stage to Επίσκεψη. Add a note and schedule a viewing.
5. Edit the contact's budget/area to inspect property suggestions. Record an offer and change its status.
6. Open **Ραντεβού & εργασίες** and complete a follow-up. Check dashboard totals and stage filters.
7. Under **Διαχείριση ακινήτων**, create a listing by selecting or dropping photos and choosing a cover, publish it and check the visitor catalog. Withdraw it and verify it is no longer available.
8. Check **Δοκιμαστικό inbox** for simulated confirmations. Compose another message from a contact card.
9. Refresh to verify persistence. Use **Επαναφορά demo** to restore the starting dataset.

## Scope and boundaries

- Eight synthetic listings, five sample enquiries, scheduled tasks and an offer initialize each visitor's browser.
- Data is stored under `oikia-interactive-demo-v1` in localStorage. It is not shared across browsers or devices and can be removed by clearing site storage.
- Use only fictional contact information. No email is actually sent. No Supabase credentials are needed by the demo.
- The simulated staff entry is intentionally password-free. It never authenticates to `/admin`, calls the production enquiry API, or changes Supabase records.
- Choose or drop up to nine photos (20 MB each), or add HTTPS URLs. Compatible local images are converted to JPEG (up to 1800 px) and kept in this browser’s IndexedDB on save. HEIC requires browser decoding support. Reset removes the listing photos. No cloud synchronization. Availability of third-party images depends on their host.
- The production CRM still requires its own staff accounts, server secret, deployment configuration and authenticated acceptance tests. The demo does not certify those integrations.
- An operational shared CRM, real email delivery, cloud photo/document uploads and background reminders remain separate production work.

## Verification

Requires the Node version specified in package.json for the app. Reducer tests use Node 22.18+ or Node 24 for built-in TypeScript stripping.

```sh
npm ci
npm run lint
npm run typecheck
node --test tests/demo-workspace.test.mjs
npm run build
```

The automated scenarios cover enquiry idempotency, invalid input, withdrawal, audit history, task/offer lifecycle, favorite toggling, reset and persisted-state validation. Browser acceptance should exercise the walkthrough above at desktop and mobile widths.
