# Oikia Select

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

Run `npm run lint`, `npm run typecheck`, and `npm run build` to check the application.

## Launch configuration

Use separate Supabase projects for staging and production. Apply the tracked migration in each. Seed demo records in staging only. An authorized operator can maintain listings in the Supabase table editor. Leave `published` off until the listing and its photos have been reviewed. Set it back to false when the listing is withdrawn. Keep IDs and slugs stable.

Set the following environment variables in the deployment. Supply the actual business details and a reviewed privacy notice. Keep `OIKIA_PUBLIC_SITE` off in preview. Enable it on the production domain after acceptance checks.

- `NEXT_PUBLIC_SITE_URL`
- `OIKIA_BUSINESS_NAME`, `OIKIA_BUSINESS_PHONE`, `OIKIA_BUSINESS_EMAIL`, `OIKIA_BUSINESS_ADDRESS`
- `OIKIA_PRIVACY_URL`
- `OIKIA_ENQUIRY_WEBHOOK_URL` and `OIKIA_ENQUIRY_WEBHOOK_TOKEN` (server only)

The HTTPS webhook must persist or queue the enquiry before returning 2xx, honor the `Idempotency-Key` header, and route it to the designated mailbox or CRM. Configure rate limiting on POST /api/enquiries at the hosting edge. Test accepted and failed requests in staging using synthetic contact details. Test an unknown listing, withdrawal, mobile navigation, sitemap, error monitoring and rollback before switching the domain. The published preview export disables forms and uses bundled demo listings.
