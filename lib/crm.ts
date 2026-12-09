export const stages = {
  new: "Νέο",
  contacted: "Έγινε επικοινωνία",
  viewing: "Επίσκεψη",
  offer: "Προσφορά",
  won: "Ολοκληρώθηκε",
  closed: "Έκλεισε",
} as const;

export const activityKinds = {
  note: "Σημείωση",
  call: "Κλήση",
  email: "Email",
  "follow-up": "Επανεπικοινωνία",
  viewing: "Επίσκεψη",
} as const;

export const offerStatuses = {
  pending: "Σε εκκρεμότητα",
  accepted: "Έγινε δεκτή",
  declined: "Απορρίφθηκε",
  withdrawn: "Αποσύρθηκε",
} as const;

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("el-GR", {
    dateStyle: "medium",
    timeZone: "Europe/Athens",
  }).format(new Date(value));
}

export function formatAmount(value: number) {
  return new Intl.NumberFormat("el-GR", { style: "currency", currency: "EUR" }).format(value);
}
