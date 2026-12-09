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
