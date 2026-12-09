import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const crmUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const crmKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function crmClient(writable = false) {
  if (!crmUrl || !crmKey) throw new Error("Missing Supabase connection settings");
  const jar = await cookies();
  return createServerClient(crmUrl, crmKey, {
    cookieOptions: { name: "oikia-crm-session", httpOnly: true, sameSite: "lax" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        if (writable) {
          for (const { name, value, options } of values) jar.set(name, value, options);
        }
      },
    },
  });
}

export async function requireStaff(writable = false) {
  if (!crmUrl || !crmKey) redirect("/admin/login");
  const client = await crmClient(writable);
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: staff } = await client.from("crm_staff").select("id,name").eq("id", user.id).maybeSingle();
  if (!staff) redirect("/admin/login?error=access");
  return { client, staff };
}
