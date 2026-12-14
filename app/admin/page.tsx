import Link from "next/link";
import { requireStaff } from "@/lib/crm-auth";
import { formatDate, stages } from "@/lib/crm";
import { Button } from "@/components/ui/button";
import { logout } from "./actions";

type Lead = {
  id: string;
  property_id: number | null;
  property_reference: string | null;
  stage: keyof typeof stages;
  created_at: string;
  crm_contacts: { name: string; email: string };
  crm_staff: { name: string } | null;
};

const pageSize = 25;

export default async function CrmHome({ searchParams }: {
  searchParams: Promise<{ stage?: string; page?: string }>;
}) {
  const { client, staff } = await requireStaff();
  const { stage, page: rawPage } = await searchParams;
  const page = rawPage && /^[1-9]\d{0,3}$/.test(rawPage) ? Number(rawPage) : 1;
  const activeStage = stage && Object.hasOwn(stages, stage) ? stage : undefined;
  const offset = (page - 1) * pageSize;
  let inbox = client.from("crm_leads")
    .select("id,property_id,property_reference,stage,created_at,crm_contacts(name,email),crm_staff(name)", { count: "exact" })
    .order("created_at", { ascending: false }).order("id").range(offset, offset + pageSize - 1);
  if (activeStage) inbox = inbox.eq("stage", activeStage);

  const [leads, tasks, ...totals] = await Promise.all([
    inbox,
    client.from("crm_activities").select("id,lead_id,kind,due_at,details")
      .is("completed_at", null).not("due_at", "is", null).order("due_at").limit(15),
    ...Object.keys(stages).map((value) => client.from("crm_leads")
      .select("id", { count: "exact", head: true }).eq("stage", value)),
  ]);
  if (leads.error || tasks.error || totals.some(({ error }) => error)) {
    throw new Error("Could not load CRM dashboard");
  }
  const rows = leads.data as unknown as Lead[];
  const pageUrl = (value: number) => "/admin?" + new URLSearchParams({
    page: String(value), ...(activeStage ? { stage: activeStage } : {}),
  });

  return (
    <>
      <header className="my-7 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-serif text-5xl">Αιτήματα πελατών</h1><p className="mt-2">{staff.name}</p></div>
        <Link className="rounded-xl bg-[#173b3f] px-5 py-3 text-white" href="/admin/properties">Διαχείριση ακινήτων</Link>
        <form action={logout}><Button variant="outline">Αποσύνδεση</Button></form>
      </header>
      <nav aria-label="Φίλτρα αιτημάτων" className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {Object.entries(stages).map(([key, title], index) => (
          <Link key={key} href={activeStage === key ? "/admin" : `/admin?stage=${key}`}
            aria-current={activeStage === key ? "page" : undefined}
            className={`rounded-2xl border p-4 ${activeStage === key ? "bg-[#173b3f] text-white" : "bg-white"}`}>
            <span className="block text-2xl font-semibold">{totals[index].count ?? 0}</span>{title}
          </Link>
        ))}
      </nav>
      <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-3xl bg-white p-5">
          <h2 className="mb-4 font-serif text-3xl">Εισερχόμενα</h2>
          {rows.length ? <ul className="divide-y">
            {rows.map((row) => (
              <li key={row.id} className="py-3">
                <Link className="flex flex-wrap justify-between gap-3 hover:underline" href={`/admin/${row.id}`}>
                  <span><strong className="block">{row.crm_contacts.name}</strong>
                    <span className="break-all text-sm">{row.crm_contacts.email}</span></span>
                  <span className="text-sm">{row.property_id ? `Ακίνητο #${row.property_id}` : "Γενικό αίτημα"} · {stages[row.stage]}
                    <span className="block">{row.crm_staff?.name ?? "Χωρίς ανάθεση"} · {formatDate(row.created_at)}</span></span>
                </Link>
              </li>
            ))}
          </ul> : <p>Δεν υπάρχουν αιτήματα σε αυτή τη σελίδα.</p>}
          <div className="mt-4 flex gap-4 text-sm">
            {page > 1 && <Link className="underline" href={pageUrl(page - 1)}>Προηγούμενη</Link>}
            {offset + pageSize < (leads.count ?? 0) && <Link className="underline" href={pageUrl(page + 1)}>Επόμενη</Link>}
          </div>
        </section>
        <section className="rounded-3xl bg-white p-5">
          <h2 className="mb-4 font-serif text-3xl">Εκκρεμότητες</h2>
          {tasks.data.length ? <ul className="divide-y">{tasks.data.map((task) => (
            <li key={task.id} className="py-3"><Link className="block hover:underline" href={`/admin/${task.lead_id}`}>
              {task.details}<span className="block text-sm">{formatDate(task.due_at)}</span>
            </Link></li>
          ))}</ul> : <p>Δεν υπάρχουν προγραμματισμένες ενέργειες.</p>}
        </section>
      </div>
    </>
  );
}
