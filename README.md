# Nikia Select

Requires Node.js 22.13 or newer. Run `npm ci` and `npm run dev`, then open http://localhost:3000. The app uses the bundled demo listings when both Supabase variables are unset.

## Supabase property catalog

1. Apply the migration in `supabase/migrations/` to the intended development Supabase project.
2. Run `supabase/seed.sql` if you want to load the demo listings. It preserves any existing rows on ID or slug conflicts.
3. Set both variables in `.env.local` for local development or in the Vercel environment for the deployment you want to connect.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

The catalog reads published listings through the Supabase Data API with a publishable key. The home page, filters, property details, and browser favorites use the same catalog. Keep listing IDs stable so saved favorites continue to resolve. The `details` JSON follows the listing fields in `lib/demo-properties.ts`, excluding `id` and `slug`. Listing images use the remote host permitted in `next.config.ts`.

Use Node 22.18+ or 24 to run `node --test tests/*.test.mjs`, `npm run lint`, `npm run build` and `npm run typecheck`.

## Private preview and release

Keep the existing `OIKIA_*` environment names and database, cookie and browser storage keys when deploying the Nikia Select branding. This preserves current configuration, favorites and demo photos.

Enable Vercel Deployment Protection before sharing a preview. Use the development Supabase project and synthetic enquiries only. Leave `NEXT_PUBLIC_SITE_URL` unset for variable preview origins or set it to the exact preview origin. Vercel preview builds disable indexing. This setting does not restrict access.

For launch, set the canonical URL and explicitly enable `OIKIA_PUBLIC_SITE` only after verifying the real listings, business contact details, privacy notice and CRM. Public mode disables `/demo` and filters out the bundled sample slugs. Keep those slugs reserved for test listings.

## Launch configuration

Use separate Supabase projects for staging and production. Apply the tracked migration in each. Seed demo records in staging only. An authorized operator can maintain listings in the Supabase table editor. Leave `published` off until the listing and its photos have been reviewed. Set it back to false when the listing is withdrawn. Keep IDs and slugs stable.

Set the following environment variables in the deployment. Supply the actual business details and a reviewed privacy notice. Keep `OIKIA_PUBLIC_SITE` off in preview. Enable it on the production domain after acceptance checks.

- `NEXT_PUBLIC_SITE_URL`
- `OIKIA_BUSINESS_NAME`, `OIKIA_BUSINESS_PHONE`, `OIKIA_BUSINESS_EMAIL`, `OIKIA_BUSINESS_ADDRESS`
- `OIKIA_PRIVACY_URL`
- `OIKIA_ENQUIRY_WEBHOOK_URL` and `OIKIA_ENQUIRY_WEBHOOK_TOKEN` (server only)

The HTTPS webhook must persist or queue the enquiry before returning 2xx, honor the `Idempotency-Key` header, and route it to the designated mailbox or CRM. Configure rate limiting on POST /api/enquiries at the hosting edge. Test accepted and failed requests in staging using synthetic contact details. Test an unknown listing, withdrawal, mobile navigation, sitemap, error monitoring and rollback before switching the domain. The published preview export disables forms and uses bundled demo listings.

## Nikia Select CRM

The staff workspace is at `/admin`. It includes an enquiry inbox, stage totals, staff assignment, contact cards, follow-up and viewing dates, offers, and the stage-change history. Property suggestions use the published catalog and the saved area and budget on the contact card.

1. Apply the catalog and CRM migrations to your chosen Supabase project. They are already applied on `oikia-select-dev`.
2. Create the first staff user in **Authentication → Users** and add that user's ID and display name to `public.crm_staff` through the Supabase table editor. An Auth account alone has no CRM access. Remove the corresponding staff row to revoke CRM access immediately.
3. Set `OIKIA_CRM_SUPABASE_SECRET_KEY` to a Supabase publishable-key companion secret (`sb_secret_…`) in the server deployment. Keep it out of `NEXT_PUBLIC_*`, Git, and browser code. Set `OIKIA_PRIVACY_URL` to the approved notice and keep the catalog's Supabase variables pointed at the same project.
4. Sign in at `/admin/login`. Submit a synthetic request on a published property, open it in the inbox and verify the property reference, assignment, stage, note, viewing date and offer. Test a visitor and an authenticated non-staff account before enabling public enquiry intake.

With the CRM secret configured, enquiries persist in Supabase before the public form confirms success. Contacts are matched by normalized email. Replaying a submission ID does not create another enquiry. Existing deployments that configure only the earlier HTTPS webhook retain webhook delivery. When both destinations are configured, CRM intake takes precedence.

Configure the hosting rate limit on public enquiry submissions before launch. The inbox is the delivery destination in CRM mode. Email notifications, an internal property editor, document storage and automated reminders are separate additions.

## Interactive demonstration

The `/demo` route provides an isolated visitor and staff walkthrough with browser-local records, property editing, enquiries, appointments, offers and a simulated email inbox. See [DEMO.md](DEMO.md) for the walkthrough, checks and production boundaries. It does not grant access to the live `/admin` workspace.
