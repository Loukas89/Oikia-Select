"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { crmClient, crmKey, crmUrl, requireStaff } from "@/lib/crm-auth";
import { activityKinds, offerStatuses, stages } from "@/lib/crm";

const uuid = z.string().uuid();
const stage = z.enum(Object.keys(stages) as [keyof typeof stages]);
const activity = z.enum(Object.keys(activityKinds) as [keyof typeof activityKinds]);
const offer = z.enum(Object.keys(offerStatuses) as [keyof typeof offerStatuses]);
const amount = z.coerce.number().finite().max(9999999999.99);
const date = z.string().date();
const optionalText = (limit: number) => z.string().trim().max(limit).transform((value) => value || null);

export async function login(form: FormData) {
  if (!crmUrl || !crmKey) redirect("/admin/login?error=config");
  const email = z.string().email().max(254).safeParse(form.get("email"));
  const password = z.string().min(1).max(256).safeParse(form.get("password"));
  if (!email.success || !password.success) redirect("/admin/login?error=access");

  const client = await crmClient(true);
  const { data, error } = await client.auth.signInWithPassword({ email: email.data, password: password.data });
  if (error || !data.user) redirect("/admin/login?error=access");
  const { data: staff } = await client.from("crm_staff").select("id").eq("id", data.user.id).maybeSingle();
  if (!staff) {
    await client.auth.signOut({ scope: "local" });
    redirect("/admin/login?error=access");
  }
  redirect("/admin");
}

export async function logout() {
  const client = await crmClient(true);
  await client.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}

export async function updateLead(form: FormData) {
  const { client } = await requireStaff(true);
  const id = uuid.parse(form.get("leadId"));
  const parsed = z.object({
    stage,
    assignee_id: z.union([uuid, z.literal("")]).transform((value) => value || null),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(`/admin/${id}?error=1`);
  const { error } = await client.from("crm_leads").update(parsed.data).eq("id", id);
  finish(id, Boolean(error));
}

export async function updateContact(form: FormData) {
  const { client } = await requireStaff(true);
  const id = uuid.parse(form.get("leadId"));
  const { data: lead } = await client.from("crm_leads").select("contact_id").eq("id", id).maybeSingle();
  const parsed = z.object({
    name: z.string().trim().min(2).max(201),
    phone: optionalText(32),
    preferred_area: optionalText(100),
    budget: z.union([z.literal("").transform(() => null), amount.pipe(z.number().nonnegative())]),
  }).safeParse(Object.fromEntries(form));
  if (!lead || !parsed.success) redirect(`/admin/${id}?error=1`);
  const { error } = await client.from("crm_contacts").update(parsed.data).eq("id", lead.contact_id);
  finish(id, Boolean(error));
}

export async function addActivity(form: FormData) {
  const { client } = await requireStaff(true);
  const id = uuid.parse(form.get("leadId"));
  const parsed = z.object({
    kind: activity,
    details: z.string().trim().min(1).max(2000),
    due: z.union([z.literal(""), date]),
  }).refine(({ kind, due }) => Boolean(due) || (kind !== "follow-up" && kind !== "viewing"))
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(`/admin/${id}?error=1`);
  const { kind, details, due } = parsed.data;
  const { error } = await client.from("crm_activities").insert({
    lead_id: id, kind, details, due_at: due ? `${due}T00:00:00Z` : null,
  });
  finish(id, Boolean(error));
}

export async function completeActivity(form: FormData) {
  const { client } = await requireStaff(true);
  const id = uuid.parse(form.get("leadId"));
  const row = uuid.parse(form.get("activityId"));
  const { error } = await client.from("crm_activities").update({ completed_at: new Date().toISOString() })
    .eq("lead_id", id).eq("id", row).is("completed_at", null);
  finish(id, Boolean(error));
}

export async function addOffer(form: FormData) {
  const { client } = await requireStaff(true);
  const id = uuid.parse(form.get("leadId"));
  const value = amount.pipe(z.number().positive()).safeParse(form.get("amount"));
  if (!value.success) redirect(`/admin/${id}?error=1`);
  const { error } = await client.from("crm_offers").insert({ lead_id: id, amount: value.data });
  finish(id, Boolean(error));
}

export async function updateOffer(form: FormData) {
  const { client } = await requireStaff(true);
  const id = uuid.parse(form.get("leadId"));
  const row = uuid.parse(form.get("offerId"));
  const value = offer.safeParse(form.get("status"));
  if (!value.success) redirect(`/admin/${id}?error=1`);
  const { error } = await client.from("crm_offers").update({ status: value.data }).eq("lead_id", id).eq("id", row);
  finish(id, Boolean(error));
}

function finish(id: string, error: boolean): never {
  if (error) redirect(`/admin/${id}?error=1`);
  revalidatePath("/admin");
  revalidatePath(`/admin/${id}`);
  redirect(`/admin/${id}`);
}
