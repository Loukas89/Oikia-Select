import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { z } from "zod";
import { requireStaff } from "@/lib/crm-auth";
import { activityKinds, formatAmount, formatDate, offerStatuses, stages } from "@/lib/crm";
import { getProperties } from "@/lib/property-catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addActivity, addOffer, completeActivity, updateContact, updateLead, updateOffer } from "../actions";

const selectClass = "h-10 w-full rounded-md border bg-white px-2";
type Contact = { name: string; email: string; phone: string | null; preferred_area: string | null; budget: number | null };
type Activity = { id: string; kind: keyof typeof activityKinds; details: string; due_at: string | null; completed_at: string | null; created_at: string };
type Offer = { id: string; amount: number; status: keyof typeof offerStatuses };
type StageHistory = { from_stage: keyof typeof stages; to_stage: keyof typeof stages; changed_at: string };

export default async function LeadPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { client } = await requireStaff();
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();

  const [lead, staff, activities, offers, history] = await Promise.all([
    client.from("crm_leads").select("*,crm_contacts(*)").eq("id", id).maybeSingle(),
    client.from("crm_staff").select("id,name").order("name"),
    client.from("crm_activities").select("*").eq("lead_id", id).order("created_at", { ascending: false }).limit(50),
    client.from("crm_offers").select("id,amount,status").eq("lead_id", id).order("created_at", { ascending: false }).limit(50),
    client.from("crm_stage_history").select("from_stage,to_stage,changed_at").eq("lead_id", id).order("changed_at", { ascending: false }).limit(30),
  ]);
  if (lead.error || staff.error || activities.error || offers.error || history.error) {
    throw new Error("Could not load CRM case");
  }
  if (!lead.data) notFound();

  const row = lead.data;
  const contact = row.crm_contacts as Contact;
  const related = await client.from("crm_leads").select("id,property_id,stage,created_at")
    .eq("contact_id", row.contact_id).neq("id", id).order("created_at", { ascending: false }).limit(10);
  if (related.error) throw new Error("Could not load related requests");
  const matches = contact.preferred_area || contact.budget !== null
    ? (await getProperties()).filter((property) => property.id !== row.property_id &&
      (!contact.preferred_area || property.area.toLocaleLowerCase("el").includes(contact.preferred_area.toLocaleLowerCase("el"))) &&
      (contact.budget === null || property.price <= contact.budget)).slice(0, 5)
    : [];

  return (
    <>
      <header className="my-7">
        <h1 className="font-serif text-5xl">{contact.name}</h1>
        <p className="mt-2">{formatDate(row.created_at)} · {row.property_id ? `Ακίνητο #${row.property_id}` : "Γενικό αίτημα"}</p>
      </header>
      {error && <p role="alert" className="my-4 rounded-lg bg-red-50 p-4 text-red-800">Η αλλαγή δεν αποθηκεύτηκε. Έλεγξε τα στοιχεία και δοκίμασε ξανά.</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Αίτημα">
          <p className="whitespace-pre-wrap break-words">{row.message}</p>
          {row.property_reference && <Link className="underline" href={`/properties/${row.property_reference}`}>Προβολή αγγελίας</Link>}
          <form action={updateLead} className="grid gap-3">
            <LeadId id={id} />
            <label className="grid gap-1">Στάδιο
              <select className={selectClass} name="stage" defaultValue={row.stage}>
                {Object.entries(stages).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
              </select>
            </label>
            <label className="grid gap-1">Υπεύθυνος
              <select className={selectClass} name="assignee_id" defaultValue={row.assignee_id ?? ""}>
                <option value="">Χωρίς ανάθεση</option>
                {staff.data.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
              </select>
            </label>
            <Button>Αποθήκευση αιτήματος</Button>
          </form>
        </Panel>
        <Panel title="Καρτέλα επαφής">
          <a className="break-all underline" href={`mailto:${contact.email}`}>{contact.email}</a>
          <form action={updateContact} className="grid gap-3">
            <LeadId id={id} />
            <label>Όνομα<Input name="name" required maxLength={201} defaultValue={contact.name} /></label>
            <label>Τηλέφωνο<Input name="phone" type="tel" maxLength={32} defaultValue={contact.phone ?? ""} /></label>
            <label>Περιοχή ενδιαφέροντος<Input name="preferred_area" maxLength={100} defaultValue={contact.preferred_area ?? ""} /></label>
            <label>Μέγιστος προϋπολογισμός (€)<Input name="budget" type="number" min="0" max="9999999999.99" step="0.01" defaultValue={contact.budget ?? ""} /></label>
            <Button>Αποθήκευση επαφής</Button>
          </form>
          {!!related.data.length && <ul className="grid gap-2">
            {related.data.map((item) => <li key={item.id}><Link className="underline" href={`/admin/${item.id}`}>
              {item.property_id ? `Ακίνητο #${item.property_id}` : "Γενικό αίτημα"} · {stages[item.stage as keyof typeof stages]} · {formatDate(item.created_at)}
            </Link></li>)}
          </ul>}
        </Panel>
        <Panel title="Επικοινωνία και ραντεβού">
          <form action={addActivity} className="grid gap-3">
            <LeadId id={id} />
            <label className="grid gap-1">Ενέργεια<select className={selectClass} name="kind">
              {Object.entries(activityKinds).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
            </select></label>
            <label>Ημερομηνία για ραντεβού ή επανεπικοινωνία<Input name="due" type="date" /></label>
            <label>Σημείωση<Textarea name="details" required maxLength={2000} /></label>
            <Button>Προσθήκη ενέργειας</Button>
          </form>
          <ul className="divide-y">{(activities.data as Activity[]).map((item) => (
            <li className="py-3" key={item.id}>
              <strong>{activityKinds[item.kind]}</strong>
              <p className="whitespace-pre-wrap break-words">{item.details}</p>
              <p className="text-sm">{formatDate(item.due_at ?? item.created_at)}{item.completed_at && " · Ολοκληρώθηκε"}</p>
              {item.due_at && !item.completed_at && <form className="mt-2" action={completeActivity}>
                <LeadId id={id} /><input type="hidden" name="activityId" value={item.id} />
                <Button size="sm" variant="outline">Ολοκλήρωση ενέργειας</Button>
              </form>}
            </li>
          ))}</ul>
        </Panel>
        <Panel title="Προσφορές">
          <form action={addOffer} className="grid gap-3">
            <LeadId id={id} />
            <label>Ποσό (€)<Input name="amount" type="number" required min="0.01" max="9999999999.99" step="0.01" /></label>
            <Button>Καταχώριση προσφοράς</Button>
          </form>
          {(offers.data as Offer[]).map((item) => (
            <form key={item.id} action={updateOffer} className="grid gap-2 border-t pt-3">
              <LeadId id={id} /><input type="hidden" name="offerId" value={item.id} />
              <label className="grid gap-1">{formatAmount(item.amount)}
                <select className={selectClass} name="status" defaultValue={item.status}>
                  {Object.entries(offerStatuses).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
                </select>
              </label>
              <Button size="sm" variant="outline">Ενημέρωση προσφοράς</Button>
            </form>
          ))}
        </Panel>
        <Panel title="Πιθανά ακίνητα">
          {matches.length ? <ul className="grid gap-2">{matches.map((property) => (
            <li key={property.id}><Link className="underline" href={`/properties/${property.slug}`}>{property.title}</Link></li>
          ))}</ul> : <p>Πρόσθεσε περιοχή ή προϋπολογισμό στην επαφή για να δεις προτάσεις.</p>}
        </Panel>
        <Panel title="Ιστορικό σταδίων">
          {history.data.length ? <ul className="grid gap-2">{(history.data as StageHistory[]).map((entry, index) => (
            <li key={index}>{formatDate(entry.changed_at)} · {stages[entry.from_stage]} → {stages[entry.to_stage]}</li>
          ))}</ul> : <p>Δεν υπάρχουν αλλαγές σταδίου.</p>}
        </Panel>
      </div>
    </>
  );
}

function LeadId({ id }: { id: string }) {
  return <input type="hidden" name="leadId" value={id} />;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="grid content-start gap-4 rounded-3xl bg-white p-5"><h2 className="font-serif text-3xl">{title}</h2>{children}</section>;
}
