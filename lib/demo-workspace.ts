import { z } from "zod";

export const stages = [
  "Νέο",
  "Επικοινωνία",
  "Επίσκεψη",
  "Προσφορά",
  "Συμφωνία",
  "Κλειστό",
] as const;
export const listingSchema = z.object({
  id: z.number(),
  title: z.string().trim().min(3).max(160),
  location: z.string().trim().min(2).max(100),
  type: z.enum(["Διαμέρισμα", "Μεζονέτα", "Βίλα", "Μονοκατοικία"]),
  transaction: z.enum(["Πώληση", "Ενοικίαση"]),
  price: z.number().positive().max(100000000),
  size: z.number().positive().max(100000),
  bedrooms: z.number().int().min(0).max(100),
  description: z.string().trim().min(10).max(5000),
  image: z
    .string()
    .url()
    .refine((v) => v.startsWith("https://"), "Χρησιμοποίησε HTTPS URL"),
  gallery: z
    .array(
      z
        .string()
        .url()
        .refine((v) => v.startsWith("https://")),
    )
    .max(8),
  published: z.boolean(),
});
export type Listing = z.infer<typeof listingSchema>;
export const leadInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().max(160),
  phone: z.string().max(40),
  message: z.string().trim().min(5).max(2000),
  propertyId: z.number(),
  budget: z.number().min(0).max(100000000),
  area: z.string().max(100),
});
export type LeadInput = z.infer<typeof leadInputSchema>;
export const leadSchema = leadInputSchema.extend({
  id: z.string(),
  stage: z.enum(stages),
  agent: z.string(),
  created: z.string(),
  notes: z.array(
    z.object({ id: z.string(), text: z.string(), at: z.string() }),
  ),
  history: z.array(z.object({ text: z.string(), at: z.string() })),
});
export type Lead = z.infer<typeof leadSchema>;
export const taskSchema = z.object({
  id: z.string(),
  leadId: z.string(),
  title: z.string().trim().min(1).max(160),
  at: z.string().datetime(),
  done: z.boolean(),
  kind: z.enum(["Επίσκεψη", "Follow-up", "Εργασία"]),
});
export type Task = z.infer<typeof taskSchema>;
export const offerSchema = z.object({
  id: z.string(),
  leadId: z.string(),
  amount: z.number().positive(),
  status: z.enum(["Εκκρεμεί", "Αποδεκτή", "Απορρίφθηκε"]),
});
export type Offer = z.infer<typeof offerSchema>;
export const stateSchema = z.object({
  version: z.literal(1),
  properties: z.array(listingSchema),
  leads: z.array(leadSchema),
  tasks: z.array(taskSchema),
  offers: z.array(offerSchema),
  favorites: z.array(z.number()),
  outbox: z.array(
    z.object({
      id: z.string(),
      to: z.string(),
      subject: z.string(),
      body: z.string(),
      at: z.string(),
    }),
  ),
});
export type DemoState = z.infer<typeof stateSchema>;
export type Action =
  | {
      type: "contact";
      id: string;
      name: string;
      email: string;
      phone: string;
      budget: number;
      area: string;
      at: string;
    }
  | { type: "listing"; value: Listing }
  | { type: "lead"; value: LeadInput; id: string; at: string }
  | {
      type: "updateLead";
      id: string;
      stage: Lead["stage"];
      agent: string;
      at: string;
    }
  | { type: "note"; id: string; text: string; at: string; noteId: string }
  | { type: "task"; value: Task }
  | { type: "toggleTask"; id: string }
  | { type: "offer"; value: Offer }
  | { type: "favorite"; id: number }
  | { type: "email"; value: DemoState["outbox"][number] };
export function reduceDemo(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case "contact":
      return {
        ...state,
        leads: state.leads.map((l) =>
          l.id === action.id
            ? {
                ...l,
                ...leadInputSchema.parse({ ...l, ...action }),
                history: [
                  { text: "Ενημέρωση στοιχείων επαφής", at: action.at },
                  ...l.history,
                ],
              }
            : l,
        ),
      };
    case "listing": {
      const v = listingSchema.parse(action.value);
      return {
        ...state,
        properties: state.properties.some((p) => p.id === v.id)
          ? state.properties.map((p) => (p.id === v.id ? v : p))
          : [v, ...state.properties],
      };
    }
    case "lead": {
      const v = leadInputSchema.parse(action.value);
      if (!state.properties.some((p) => p.id === v.propertyId && p.published))
        throw new Error("Το ακίνητο δεν είναι διαθέσιμο.");
      if (state.leads.some((l) => l.id === action.id)) return state;
      return {
        ...state,
        leads: [
          {
            ...v,
            id: action.id,
            created: action.at,
            stage: "Νέο",
            agent: "Χωρίς ανάθεση",
            notes: [],
            history: [{ text: "Υποβολή ενδιαφέροντος", at: action.at }],
          },
          ...state.leads,
        ],
        outbox: [
          {
            id: action.id,
            to: v.email,
            subject: "Λάβαμε το ενδιαφέρον σας",
            body: "Το αίτημά σας καταχωρίστηκε στο demo CRM. Αυτό είναι δοκιμαστικό μήνυμα, δεν έχει σταλεί email.",
            at: action.at,
          },
          ...state.outbox,
        ],
      };
    }
    case "updateLead":
      return {
        ...state,
        leads: state.leads.map((l) =>
          l.id === action.id
            ? {
                ...l,
                stage: action.stage,
                agent: action.agent,
                history: [
                  {
                    text: `${l.stage} → ${action.stage} · ${action.agent}`,
                    at: action.at,
                  },
                  ...l.history,
                ],
              }
            : l,
        ),
      };
    case "note":
      if (!action.text.trim()) return state;
      return {
        ...state,
        leads: state.leads.map((l) =>
          l.id === action.id
            ? {
                ...l,
                notes: [
                  {
                    id: action.noteId,
                    text: action.text.trim().slice(0, 2000),
                    at: action.at,
                  },
                  ...l.notes,
                ],
              }
            : l,
        ),
      };
    case "task":
      if (!state.leads.some((l) => l.id === action.value.leadId))
        throw new Error("Άγνωστο αίτημα");
      return {
        ...state,
        tasks: [taskSchema.parse(action.value), ...state.tasks],
      };
    case "toggleTask":
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.id ? { ...t, done: !t.done } : t,
        ),
      };
    case "offer":
      if (!state.leads.some((l) => l.id === action.value.leadId))
        throw new Error("Άγνωστο αίτημα");
      return {
        ...state,
        offers: state.offers.some((o) => o.id === action.value.id)
          ? state.offers.map((o) =>
              o.id === action.value.id ? offerSchema.parse(action.value) : o,
            )
          : [offerSchema.parse(action.value), ...state.offers],
      };
    case "favorite":
      return {
        ...state,
        favorites: state.favorites.includes(action.id)
          ? state.favorites.filter((id) => id !== action.id)
          : [...state.favorites, action.id],
      };
    case "email":
      return { ...state, outbox: [action.value, ...state.outbox] };
  }
}
export function seedDemo(properties: Listing[], now = new Date()): DemoState {
  properties = properties.map((p) => listingSchema.parse(p));
  const at = now.toISOString();
  const next = new Date(now.getTime() + 86400000).toISOString();
  const names = [
    "Άννα Demo",
    "Νίκος Demo",
    "Ελένη Demo",
    "Πέτρος Demo",
    "Μαρία Demo",
  ];
  const leads: Lead[] = names.map((name, i) => ({
    id: `demo-${i + 1}`,
    name,
    email: `visitor${i + 1}@example.com`,
    phone: "",
    message: "Θα ήθελα περισσότερες πληροφορίες και μία επίσκεψη στο ακίνητο.",
    propertyId: properties[i % properties.length].id,
    budget: properties[i % properties.length].price * 1.1,
    area: properties[i % properties.length].location,
    stage: stages[i],
    agent: i % 2 ? "Σοφία Demo" : "Λουκάς Demo",
    created: at,
    notes: [],
    history: [{ text: "Δοκιμαστικό αίτημα", at }],
  }));
  return {
    version: 1,
    properties,
    leads,
    tasks: [
      {
        id: "task-1",
        leadId: "demo-3",
        title: "Επίσκεψη στο ακίνητο",
        at: next,
        done: false,
        kind: "Επίσκεψη",
      },
      {
        id: "task-2",
        leadId: "demo-2",
        title: "Επικοινωνία για διαθεσιμότητα",
        at: next,
        done: false,
        kind: "Follow-up",
      },
    ],
    offers: [
      {
        id: "offer-1",
        leadId: "demo-4",
        amount: properties[3].price * 0.95,
        status: "Εκκρεμεί",
      },
    ],
    favorites: [],
    outbox: [],
  };
}
