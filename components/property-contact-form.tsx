"use client";

import { useEnquiry } from "@/hooks/use-enquiry";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function PropertyContactForm({
  propertyTitle,
  propertySlug,
  privacyUrl,
}: {
  propertyTitle: string;
  propertySlug: string;
  privacyUrl?: string;
}) {
  const { status, submit } = useEnquiry(propertySlug);

  if (!privacyUrl) {
    return <p role="status">Τα αιτήματα επίσκεψης δεν είναι ενεργά στην προεπισκόπηση.</p>;
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-2xl bg-[#e7eee8] p-5 text-sm leading-6 text-[#173b3f]">
        <strong className="block">Το αίτημά σου καταχωρίστηκε.</strong>
        <span className="mt-1 block">
          Θα επικοινωνήσουμε μαζί σου για το «{propertyTitle}».
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-3"
    >
      <input hidden tabIndex={-1} autoComplete="off" name="website" defaultValue="" />
      <Input
        required
        name="fullName"
        autoComplete="name"
        placeholder="Ονοματεπώνυμο"
        aria-label="Ονοματεπώνυμο"
        className="h-11 rounded-xl bg-white"
      />

      <Input
        required
        name="email"
        type="email"
        autoComplete="email"
        placeholder="Email"
        aria-label="Email"
        className="h-11 rounded-xl bg-white"
      />

      <Input
        name="phone"
        type="tel"
        autoComplete="tel"
        placeholder="Τηλέφωνο"
        aria-label="Τηλέφωνο"
        className="h-11 rounded-xl bg-white"
      />

      <Textarea
        required
        name="message"
        defaultValue={`Ενδιαφέρομαι για το ακίνητο: ${propertyTitle}`}
        aria-label="Μήνυμα"
        className="min-h-28 rounded-xl bg-white"
      />

      <label className="flex items-start gap-2 text-sm">
        <input required name="privacyConsent" type="checkbox" className="mt-1" />
        <span>Έχω διαβάσει την <a href={privacyUrl} className="underline">πολιτική απορρήτου</a>.</span>
      </label>
      {status === "error" && <p role="alert">Η αποστολή απέτυχε. Δοκίμασε ξανά.</p>}
      <Button
        disabled={status === "pending"}
        type="submit"
        className="mt-2 h-11 rounded-full bg-[#173b3f] text-white hover:bg-[#244e52]"
      >
        {status === "pending" ? "Αποστολή…" : "Ζήτησε επίσκεψη"}
        <Send />
      </Button>

      <p className="text-[11px] leading-5 text-[#718084]">
        Υποβάλλοντας τη φόρμα συμφωνείς να χρησιμοποιήσουμε τα στοιχεία σου
        αποκλειστικά για την επικοινωνία σχετικά με το ακίνητο.
      </p>
    </form>
  );
}
