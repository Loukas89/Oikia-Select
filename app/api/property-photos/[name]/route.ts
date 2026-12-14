import { createClient } from "@supabase/supabase-js";
import { bucket, photoName } from "@/lib/listing";
import { crmUrl, crmKey } from "@/lib/crm-auth";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (!crmUrl || !crmKey || !photoName.test(name))
    return new Response(null, { status: 404 });
  // Always use anonymous RLS, even when the visitor is logged into the CRM.
  const client = createClient(crmUrl, crmKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await client.storage.from(bucket).download(name);
  return new Response(data, {
    status: data ? 200 : 404,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
