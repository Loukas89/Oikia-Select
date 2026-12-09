"use client";

import { useEnquiry } from "@/hooks/use-enquiry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm({ privacyUrl }: { privacyUrl?: string }) {
  const { status, submit, reset } = useEnquiry();

  if (!privacyUrl) {
    return <p role="status">Η ηλεκτρονική επικοινωνία δεν είναι ενεργή στην προεπισκόπηση.</p>;
  }

  if (status === "sent") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-[2rem] bg-[#e6eee9] p-10 text-center"
      >
        <p className="font-serif text-3xl text-[#173b3f]">
          Ευχαριστούμε.
        </p>

        <p className="mt-3 text-[#607277]">
          Λάβαμε το μήνυμά σου και θα επικοινωνήσουμε σύντομα.
        </p>

        <Button
          type="button"
          variant="outline"
          className="mt-6 rounded-full"
          onClick={reset}
        >
          Νέο μήνυμα
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <input hidden tabIndex={-1} autoComplete="off" name="website" defaultValue="" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          required
          name="firstName"
          autoComplete="given-name"
          placeholder="Όνομα"
          aria-label="Όνομα"
          className="h-12 rounded-xl bg-white"
        />

        <Input
          required
          name="lastName"
          autoComplete="family-name"
          placeholder="Επώνυμο"
          aria-label="Επώνυμο"
          className="h-12 rounded-xl bg-white"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          required
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Email"
          aria-label="Email"
          className="h-12 rounded-xl bg-white"
        />

        <Input
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="Τηλέφωνο"
          aria-label="Τηλέφωνο"
          className="h-12 rounded-xl bg-white"
        />
      </div>

      <NativeSelect
        required
        name="contactReason"
        defaultValue=""
        aria-label="Λόγος επικοινωνίας"
        className="h-12 w-full rounded-xl bg-white"
      >
        <NativeSelectOption value="" disabled>
          Λόγος επικοινωνίας
        </NativeSelectOption>

        <NativeSelectOption value="property-search">
          Αναζήτηση ακινήτου
        </NativeSelectOption>

        <NativeSelectOption value="property-listing">
          Ανάθεση ακινήτου
        </NativeSelectOption>

        <NativeSelectOption value="investment">
          Επενδυτικό ενδιαφέρον
        </NativeSelectOption>

        <NativeSelectOption value="other">
          Άλλο
        </NativeSelectOption>
      </NativeSelect>

      <Textarea
        required
        name="message"
        placeholder="Πες μας λίγα περισσότερα..."
        aria-label="Μήνυμα"
        className="min-h-40 rounded-xl bg-white"
      />

      <label className="flex items-start gap-3 text-xs leading-5 text-[#607277]">
        <input
          required
          name="privacyConsent"
          type="checkbox"
          className="mt-1 accent-[#173b3f]"
        />

        <span>
          Έχω διαβάσει την <a href={privacyUrl} className="underline">πολιτική απορρήτου</a>.
        </span>
      </label>

      {status === "error" && <p role="alert">Η αποστολή απέτυχε. Δοκίμασε ξανά.</p>}
      <Button
        disabled={status === "pending"}
        type="submit"
        className="mt-2 h-12 rounded-full bg-[#173b3f] text-white hover:bg-[#244e52]"
      >
        {status === "pending" ? "Αποστολή…" : "Αποστολή μηνύματος"}
      </Button>
    </form>
  );
}