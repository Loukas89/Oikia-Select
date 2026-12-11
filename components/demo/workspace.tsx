"use client";
/* eslint-disable @next/next/no-img-element -- Demo users can supply HTTPS photo URLs; images are not sent through the production optimizer. */
/* Browser-local demonstration. Never calls production APIs or grants staff access. */
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Building2,
  Heart,
  LayoutDashboard,
  Users,
  CalendarDays,
  Mail,
  RotateCcw,
  Plus,
  Search,
  LogOut,
  Check,
  X,
} from "lucide-react";
import { demoProperties } from "@/lib/demo-properties";
import {
  reduceDemo,
  seedDemo,
  stateSchema,
  stages,
  type DemoState,
  type Listing,
  type Lead,
  type Action,
  type Offer,
} from "@/lib/demo-workspace";
import "./workspace.css";
const KEY = "oikia-interactive-demo-v1";
const initial = () =>
  seedDemo(demoProperties.map((p) => ({ ...p, published: true })));
const money = (n: number) =>
  new Intl.NumberFormat("el-GR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
const date = (s: string) =>
  new Date(s).toLocaleString("el-GR", {
    dateStyle: "short",
    timeStyle: "short",
  });
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="dw-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
function Popup({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  }, [close]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {
        const all = Array.from(
          ref.current?.querySelectorAll<HTMLElement>(
            "button,input,select,textarea,a[href]",
          ) ?? [],
        ).filter((el) => !el.hasAttribute("disabled"));
        const first = all[0],
          last = all.at(-1);
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", h);
    return () => {
      document.removeEventListener("keydown", h);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <div className="dw-overlay">
      <section
        ref={ref}
        tabIndex={-1}
        className="dw-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header>
          <h2>{title}</h2>
          <button onClick={close} aria-label="Κλείσιμο">
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
export default function DemoWorkspace() {
  const [state, setState] = useState<DemoState | null>(null);
  const [tab, setTab] = useState("catalog");
  const [staff, setStaff] = useState(false);
  const [login, setLogin] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [transaction, setTransaction] = useState("");
  const [kind, setKind] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minSize, setMinSize] = useState("");
  const [beds, setBeds] = useState("");
  const [sort, setSort] = useState("default");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [property, setProperty] = useState<Listing | null>(null);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState("");
  const [reset, setReset] = useState(false);
  const [photo, setPhoto] = useState(0);
  // Hydrate browser-only storage after SSR; the initial server and client render both show a loading state.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? stateSchema.safeParse(JSON.parse(raw)) : null;
      setState(parsed?.success ? parsed.data : initial());
      if (raw && !parsed?.success)
        setError(
          "Τα αποθηκευμένα δεδομένα δεν ήταν συμβατά. Φορτώθηκε νέο demo.",
        );
    } catch {
      setState(initial());
      setError(
        "Η αποθήκευση δεν είναι διαθέσιμη. Οι αλλαγές διατηρούνται μόνο όσο μένει ανοιχτή η σελίδα.",
      );
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  function save(next: DemoState) {
    setState(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setError(
        "Δεν ήταν δυνατή η αποθήκευση στον browser. Μην ανανεώσεις τη σελίδα πριν ολοκληρώσεις τη δοκιμή.",
      );
    }
  }
  function act(action: Action) {
    if (!state) return;
    try {
      setError("");
      save(reduceDemo(state, action));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Η ενέργεια απέτυχε.");
    }
  }
  if (!state)
    return (
      <main className="dw">
        <p className="dw-loading">Προετοιμασία του demo…</p>
      </main>
    );
  const lead = state.leads.find((l) => l.id === leadId);
  const visible = state.properties
    .filter(
      (p) =>
        p.published &&
        (!transaction || p.transaction === transaction) &&
        (!kind || p.type === kind) &&
        (!maxPrice || p.price <= Number(maxPrice)) &&
        (!minSize || p.size >= Number(minSize)) &&
        (!beds || p.bedrooms >= Number(beds)) &&
        (!favoritesOnly || state.favorites.includes(p.id)) &&
        `${p.title} ${p.location}`
          .toLocaleLowerCase("el")
          .includes(query.toLocaleLowerCase("el")),
    )
    .sort((a, b) =>
      sort === "price-up"
        ? a.price - b.price
        : sort === "price-down"
          ? b.price - a.price
          : sort === "size"
            ? b.size - a.size
            : 0,
    );
  const selectedProperty = lead
    ? state.properties.find((p) => p.id === lead.propertyId)
    : null;
  const leads = state.leads.filter(
    (l) =>
      (!stageFilter || l.stage === stageFilter) &&
      `${l.name} ${l.email} ${l.message}`
        .toLocaleLowerCase("el")
        .includes(query.toLocaleLowerCase("el")),
  );
  const tasks = [...state.tasks].sort((a, b) => a.at.localeCompare(b.at));
  function navigate(next: string) {
    setTab(next);
    setQuery("");
    setMessage("");
  }
  function openProperty(p: Listing) {
    setProperty(p);
    setPhoto(0);
    setMessage("");
  }
  function newProperty() {
    setEditing({
      ...demoProperties[0],
      id: Math.max(...state!.properties.map((p) => p.id), 0) + 1,
      title: "",
      location: "",
      description: "",
      price: 1,
      size: 1,
      bedrooms: 0,
      gallery: [],
      published: false,
    });
  }
  function submitListing(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const d = new FormData(e.currentTarget);
    const value = {
      ...editing,
      title: String(d.get("title")),
      location: String(d.get("location")),
      type: String(d.get("type")) as Listing["type"],
      transaction: String(d.get("transaction")) as Listing["transaction"],
      price: Number(d.get("price")),
      size: Number(d.get("size")),
      bedrooms: Number(d.get("bedrooms")),
      description: String(d.get("description")),
      image: String(d.get("image")),
      gallery: String(d.get("gallery"))
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      published: d.get("published") === "on",
    };
    try {
      save(reduceDemo(state!, { type: "listing", value }));
      setEditing(null);
      setMessage("Το ακίνητο αποθηκεύτηκε.");
      setError("");
    } catch {
      setError(
        "Έλεγξε τα πεδία: θετική τιμή και επιφάνεια, περιγραφή τουλάχιστον 10 χαρακτήρων και έγκυρα HTTPS URLs εικόνων (έως 8).",
      );
    }
  }
  function submitEnquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!property) return;
    const d = new FormData(e.currentTarget);
    try {
      const next = reduceDemo(state!, {
        type: "lead",
        id: uid(),
        at: now(),
        value: {
          name: String(d.get("name")),
          email: String(d.get("email")),
          phone: String(d.get("phone")),
          message: String(d.get("message")),
          propertyId: property.id,
          budget: Number(d.get("budget")),
          area: property.location,
        },
      });
      save(next);
      setProperty(null);
      setMessage(
        "Το αίτημα καταχωρίστηκε! Άνοιξε το CRM για να το διαχειριστείς. Η επιβεβαίωση βρίσκεται στο δοκιμαστικό inbox.",
      );
    } catch {
      setError(
        "Δεν καταχωρίστηκε το αίτημα. Έλεγξε τα πεδία και τη διαθεσιμότητα του ακινήτου.",
      );
    }
  }
  function taskForm(e: FormEvent<HTMLFormElement>, l: Lead) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    act({
      type: "task",
      value: {
        id: uid(),
        leadId: l.id,
        title: String(d.get("title")).trim(),
        at: new Date(String(d.get("at"))).toISOString(),
        done: false,
        kind: String(d.get("kind")) as "Επίσκεψη" | "Follow-up" | "Εργασία",
      },
    });
    e.currentTarget.reset();
    setMessage("Η ενέργεια προστέθηκε στο ημερολόγιο.");
  }
  return (
    <main className="dw">
      <div className="dw-banner">
        <span>
          <b>INTERACTIVE DEMO</b> · Συνθετικά δεδομένα · Οι αλλαγές
          αποθηκεύονται μόνο σε αυτόν τον browser
        </span>
        <button onClick={() => setReset(true)}>
          <RotateCcw size={15} />
          Επαναφορά demo
        </button>
      </div>
      <div className="dw-shell">
        <aside className="dw-sidebar">
          <div className="dw-brand">
            <span>O</span>
            <div>
              Oikia Select<small>PROPERTY WORKSPACE</small>
            </div>
          </div>
          <p className="dw-nav-label">ΕΜΠΕΙΡΙΑ ΕΠΙΣΚΕΠΤΗ</p>
          <button
            className={tab === "catalog" ? "active" : ""}
            onClick={() => navigate("catalog")}
          >
            <Building2 size={19} />
            Κατάλογος
          </button>
          <button
            onClick={() => {
              navigate("catalog");
              setFavoritesOnly((v) => !v);
            }}
          >
            <Heart size={19} />
            Αγαπημένα <span>{state.favorites.length}</span>
          </button>
          <p className="dw-nav-label">ΓΡΑΦΕΙΟ & ΣΥΝΕΡΓΑΤΕΣ</p>
          {staff ? (
            <>
              <button
                className={tab === "dashboard" ? "active" : ""}
                onClick={() => navigate("dashboard")}
              >
                <LayoutDashboard size={19} />
                Επισκόπηση
              </button>
              <button
                className={tab === "leads" ? "active" : ""}
                onClick={() => navigate("leads")}
              >
                <Users size={19} />
                Αιτήματα & επαφές <span>{state.leads.length}</span>
              </button>
              <button
                className={tab === "tasks" ? "active" : ""}
                onClick={() => navigate("tasks")}
              >
                <CalendarDays size={19} />
                Ραντεβού & εργασίες
              </button>
              <button
                className={tab === "properties" ? "active" : ""}
                onClick={() => navigate("properties")}
              >
                <Building2 size={19} />
                Διαχείριση ακινήτων
              </button>
              <button
                className={tab === "outbox" ? "active" : ""}
                onClick={() => navigate("outbox")}
              >
                <Mail size={19} />
                Δοκιμαστικό inbox
              </button>
              <button
                onClick={() => {
                  setStaff(false);
                  navigate("catalog");
                  setLeadId(null);
                  setEditing(null);
                }}
              >
                <LogOut size={19} />
                Έξοδος demo
              </button>
            </>
          ) : (
            <button className="dw-primary" onClick={() => setLogin(true)}>
              Είσοδος στο demo CRM
            </button>
          )}
          <div className="dw-tip">
            <b>Δοκίμασε τη διαδρομή</b>
            <p>
              Διάλεξε ακίνητο, στείλε ενδιαφέρον και διαχειρίσου το αίτημα στο
              CRM.
            </p>
            <small>
              Χρησιμοποίησε μόνο φανταστικά στοιχεία. Δεν αποστέλλονται
              πραγματικά email.
            </small>
          </div>
        </aside>
        <section className="dw-main">
          <header className="dw-heading">
            <div>
              <p className="dw-eyebrow">CURATED HOMES. CONNECTED PEOPLE.</p>
              <h1>
                {
                  (
                    {
                      catalog: "Βρες τον επόμενο χώρο σου",
                      dashboard: "Η εικόνα του γραφείου",
                      leads: "Κάθε ενδιαφέρον, μια ευκαιρία",
                      tasks: "Οι επόμενες κινήσεις",
                      properties: "Το χαρτοφυλάκιό σου",
                      outbox: "Επικοινωνίες δοκιμής",
                    } as Record<string, string>
                  )[tab]
                }
              </h1>
              <p>
                {staff
                  ? "Συνδεδεμένος ως Λουκάς Demo · λειτουργία προσομοίωσης"
                  : "Εξερεύνησε επιλεγμένα ακίνητα και δοκίμασε όλες τις λειτουργίες."}
              </p>
            </div>
            <span className="dw-pill">DEMO / SANDBOX</span>
          </header>
          {message && (
            <div className="dw-success" role="status">
              {message}
              <button
                onClick={() => setMessage("")}
                aria-label="Κλείσιμο μηνύματος"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {error && (
            <div className="dw-error" role="alert">
              {error}
              <button
                onClick={() => setError("")}
                aria-label="Κλείσιμο σφάλματος"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {tab === "catalog" && (
            <>
              <div className="dw-filters">
                <Field label="Αναζήτηση / περιοχή">
                  <div className="dw-search">
                    <Search size={17} />
                    <input
                      aria-label="Αναζήτηση ακινήτου"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="π.χ. Γλυφάδα"
                    />
                  </div>
                </Field>
                <Field label="Συναλλαγή">
                  <select
                    value={transaction}
                    onChange={(e) => setTransaction(e.target.value)}
                  >
                    <option value="">Όλες</option>
                    <option>Πώληση</option>
                    <option>Ενοικίαση</option>
                  </select>
                </Field>
                <Field label="Τύπος">
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value)}
                  >
                    <option value="">Όλοι</option>
                    {["Διαμέρισμα", "Μεζονέτα", "Βίλα", "Μονοκατοικία"].map(
                      (t) => (
                        <option key={t}>{t}</option>
                      ),
                    )}
                  </select>
                </Field>
                <Field label="Έως (€)">
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Χωρίς όριο"
                  />
                </Field>
                <Field label="Από τ.μ.">
                  <input
                    type="number"
                    min="0"
                    value={minSize}
                    onChange={(e) => setMinSize(e.target.value)}
                  />
                </Field>
                <Field label="Υπνοδωμάτια ≥">
                  <input
                    type="number"
                    min="0"
                    value={beds}
                    onChange={(e) => setBeds(e.target.value)}
                  />
                </Field>
              </div>
              <div className="dw-row">
                <p>
                  {visible.length} ακίνητα{" "}
                  {favoritesOnly ? "· μόνο αγαπημένα" : ""}
                </p>
                <div className="dw-actions">
                  <button
                    onClick={() => {
                      setQuery("");
                      setTransaction("");
                      setKind("");
                      setMaxPrice("");
                      setMinSize("");
                      setBeds("");
                      setFavoritesOnly(false);
                      setSort("default");
                    }}
                  >
                    Καθαρισμός
                  </button>
                  <select
                    aria-label="Ταξινόμηση"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="default">Προτεινόμενα</option>
                    <option value="price-up">Τιμή: αύξουσα</option>
                    <option value="price-down">Τιμή: φθίνουσα</option>
                    <option value="size">Μεγαλύτερη επιφάνεια</option>
                  </select>
                </div>
              </div>
              <div className="dw-grid">
                {visible.map((p) => (
                  <article className="dw-card" key={p.id}>
                    <div className="dw-photo">
                      <img
                        src={p.image}
                        alt={p.title}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = "/og.png";
                        }}
                      />
                      <span>{p.transaction}</span>
                      <button
                        aria-label={`Αγαπημένο: ${p.title}`}
                        aria-pressed={state.favorites.includes(p.id)}
                        onClick={() => act({ type: "favorite", id: p.id })}
                      >
                        <Heart
                          size={20}
                          fill={
                            state.favorites.includes(p.id)
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>
                    </div>
                    <div className="dw-card-body">
                      <small>
                        {p.location} · OIK-{p.id.toString().padStart(4, "0")}
                      </small>
                      <h2>
                        <button onClick={() => openProperty(p)}>
                          {p.title}
                        </button>
                      </h2>
                      <p>
                        {p.size} τ.μ. · {p.bedrooms} υπνοδωμάτια · {p.type}
                      </p>
                      <div className="dw-row">
                        <b>
                          {money(p.price)}
                          {p.transaction === "Ενοικίαση" ? "/μήνα" : ""}
                        </b>
                        <button onClick={() => openProperty(p)}>Προβολή</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {!visible.length && (
                <div className="dw-empty">
                  Δεν βρέθηκαν ακίνητα. Άλλαξε τα φίλτρα ή πρόσθεσε αγαπημένα.
                </div>
              )}
            </>
          )}
          {staff && tab === "dashboard" && (
            <>
              <div className="dw-stats">
                {[
                  [
                    "Δημοσιευμένα ακίνητα",
                    state.properties.filter((p) => p.published).length,
                  ],
                  [
                    "Νέα αιτήματα",
                    state.leads.filter((l) => l.stage === "Νέο").length,
                  ],
                  ["Ανοιχτές ενέργειες", tasks.filter((t) => !t.done).length],
                  [
                    "Συμφωνίες",
                    state.leads.filter((l) => l.stage === "Συμφωνία").length,
                  ],
                ].map(([label, n]) => (
                  <div key={label} className="dw-stat">
                    <small>{label}</small>
                    <strong>{n}</strong>
                  </div>
                ))}
              </div>
              <div className="dw-panel">
                <h2>Πορεία αιτημάτων</h2>
                <div className="dw-pipeline">
                  {stages.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        navigate("leads");
                        setStageFilter(s);
                      }}
                    >
                      <span>{s}</span>
                      <strong>
                        {state.leads.filter((l) => l.stage === s).length}
                      </strong>
                      <i
                        style={{
                          width: `${Math.max(4, (state.leads.filter((l) => l.stage === s).length / Math.max(1, state.leads.length)) * 100)}%`,
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="dw-panel">
                <h2>Προσεχείς ενέργειες</h2>
                {tasks
                  .filter((t) => !t.done)
                  .slice(0, 5)
                  .map((t) => (
                    <button
                      className="dw-list-row"
                      key={t.id}
                      onClick={() => setLeadId(t.leadId)}
                    >
                      <span>
                        {t.title}
                        <small>
                          {state.leads.find((l) => l.id === t.leadId)?.name}
                        </small>
                      </span>
                      <b>{date(t.at)}</b>
                    </button>
                  ))}
                {!tasks.some((t) => !t.done) && (
                  <p>Δεν υπάρχουν ανοιχτές ενέργειες.</p>
                )}
              </div>
            </>
          )}
          {staff && tab === "leads" && (
            <>
              <div className="dw-row">
                <input
                  aria-label="Αναζήτηση επαφής"
                  placeholder="Όνομα ή email…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <select
                  aria-label="Στάδιο αιτήματος"
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                >
                  <option value="">Όλα τα στάδια</option>
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="dw-panel">
                {leads.map((l) => (
                  <button
                    className="dw-list-row"
                    key={l.id}
                    onClick={() => setLeadId(l.id)}
                  >
                    <span>
                      <b>{l.name}</b>
                      <small>
                        {
                          state.properties.find((p) => p.id === l.propertyId)
                            ?.title
                        }{" "}
                        · {l.email}
                      </small>
                    </span>
                    <span className="dw-tag">{l.stage}</span>
                    <span>{l.agent}</span>
                  </button>
                ))}
                {!leads.length && (
                  <p>Δεν υπάρχουν αιτήματα με αυτά τα φίλτρα.</p>
                )}
              </div>
            </>
          )}
          {staff && tab === "tasks" && (
            <div className="dw-panel">
              <p>
                Πρόσθεσε επισκέψεις και follow-up από την καρτέλα ενός
                αιτήματος.
              </p>
              {tasks.map((t) => (
                <div className="dw-list-row" key={t.id}>
                  <button
                    aria-label={`Ολοκλήρωση: ${t.title}`}
                    aria-pressed={t.done}
                    onClick={() => act({ type: "toggleTask", id: t.id })}
                    className={t.done ? "dw-done" : ""}
                  >
                    {t.done ? (
                      <Check size={18} />
                    ) : (
                      <span className="dw-checkbox" />
                    )}
                  </button>
                  <button onClick={() => setLeadId(t.leadId)}>
                    <b className={t.done ? "dw-strike" : ""}>{t.title}</b>
                    <small>
                      {state.leads.find((l) => l.id === t.leadId)?.name} ·{" "}
                      {t.kind}
                    </small>
                  </button>
                  <span>
                    {date(t.at)}
                    <small>
                      {t.done
                        ? "Ολοκληρώθηκε"
                        : new Date(t.at) < new Date()
                          ? "Εκπρόθεσμο"
                          : "Προγραμματισμένο"}
                    </small>
                  </span>
                </div>
              ))}
            </div>
          )}
          {staff && tab === "properties" && (
            <>
              <div className="dw-row">
                <p>{state.properties.length} καταχωρίσεις</p>
                <button className="dw-primary" onClick={newProperty}>
                  <Plus size={18} />
                  Νέο ακίνητο
                </button>
              </div>
              <div className="dw-panel">
                {state.properties.map((p) => (
                  <div className="dw-list-row" key={p.id}>
                    <img className="dw-thumb" src={p.image} alt="" />
                    <span>
                      <b>{p.title}</b>
                      <small>
                        {p.location} · {money(p.price)}
                      </small>
                    </span>
                    <span className="dw-tag">
                      {p.published ? "Δημοσιευμένο" : "Πρόχειρο"}
                    </span>
                    <div className="dw-actions">
                      <button onClick={() => setEditing(p)}>Επεξεργασία</button>
                      <button
                        onClick={() =>
                          act({
                            type: "listing",
                            value: { ...p, published: !p.published },
                          })
                        }
                      >
                        {p.published ? "Απόσυρση" : "Δημοσίευση"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {staff && tab === "outbox" && (
            <>
              <p>
                Προσομοίωση email. Κανένα μήνυμα δεν αποστέλλεται σε πραγματική
                διεύθυνση.
              </p>
              {state.outbox.map((m) => (
                <article className="dw-panel" key={m.id}>
                  <small>
                    {date(m.at)} · Προς: {m.to}
                  </small>
                  <h2>{m.subject}</h2>
                  <p className="dw-pre">{m.body}</p>
                  <span className="dw-tag">Μόνο demo</span>
                </article>
              ))}
              {!state.outbox.length && (
                <div className="dw-empty">
                  Υπόβαλε ένα ενδιαφέρον ή γράψε μήνυμα από μια καρτέλα επαφής.
                </div>
              )}
            </>
          )}
        </section>
      </div>
      {login && (
        <Popup title="Δοκιμή ως συνεργάτης" close={() => setLogin(false)}>
          <p>
            Άνοιξε τον χώρο εργασίας ως <b>Λουκάς Demo</b>. Η είσοδος αυτή είναι
            προσομοίωση και δεν δίνει πρόσβαση στο πραγματικό CRM.
          </p>
          <p>
            Όλες οι αλλαγές μένουν στον browser σου. Δεν απαιτείται πραγματικός
            λογαριασμός ή κωδικός.
          </p>
          <button
            className="dw-primary"
            onClick={() => {
              setStaff(true);
              setLogin(false);
              navigate("dashboard");
            }}
          >
            Έναρξη δοκιμαστικής συνεδρίας
          </button>
        </Popup>
      )}
      {reset && (
        <Popup
          title="Επαναφορά δοκιμαστικών δεδομένων;"
          close={() => setReset(false)}
        >
          <p>
            Θα διαγραφούν μόνο οι αλλαγές αυτού του demo στον browser σου και θα
            φορτωθούν τα αρχικά ακίνητα, αιτήματα και ραντεβού.
          </p>
          <div className="dw-actions">
            <button onClick={() => setReset(false)}>Ακύρωση</button>
            <button
              className="dw-primary"
              onClick={() => {
                save(initial());
                setReset(false);
                setLeadId(null);
                setProperty(null);
                setMessage("Το demo επανήλθε στην αρχική του κατάσταση.");
              }}
            >
              Επαναφορά
            </button>
          </div>
        </Popup>
      )}
      {property && (
        <Popup title={property.title} close={() => setProperty(null)}>
          <img
            className="dw-hero-image"
            src={[property.image, ...property.gallery][photo]}
            alt={`${property.title} — φωτογραφία ${photo + 1}`}
          />
          <div className="dw-actions">
            {[property.image, ...property.gallery].map((src, i) => (
              <button
                key={`${src}-${i}`}
                aria-label={`Φωτογραφία ${i + 1}`}
                aria-pressed={photo === i}
                onClick={() => setPhoto(i)}
              >
                <img className="dw-thumb" src={src} alt="" />
              </button>
            ))}
          </div>
          <div className="dw-row">
            <p>
              {property.location} · {property.size} τ.μ. · {property.bedrooms}{" "}
              υπνοδωμάτια
            </p>
            <b>{money(property.price)}</b>
          </div>
          <p>{property.description}</p>
          <h3>Εκδήλωση ενδιαφέροντος</h3>
          <p>Χρησιμοποίησε φανταστικά στοιχεία για τη δοκιμή.</p>
          <form onSubmit={submitEnquiry} className="dw-form">
            <Field label="Ονοματεπώνυμο">
              <input
                name="name"
                required
                minLength={2}
                maxLength={100}
                defaultValue="Επισκέπτης Demo"
              />
            </Field>
            <Field label="Email">
              <input
                name="email"
                type="email"
                required
                defaultValue="visitor@example.com"
              />
            </Field>
            <Field label="Τηλέφωνο (προαιρετικό)">
              <input name="phone" maxLength={40} />
            </Field>
            <Field label="Budget (€)">
              <input
                name="budget"
                type="number"
                min="0"
                max="100000000"
                defaultValue={property.price}
                required
              />
            </Field>
            <Field label="Μήνυμα">
              <textarea
                name="message"
                minLength={5}
                maxLength={2000}
                required
                defaultValue="Θα ήθελα να προγραμματίσω μία επίσκεψη."
              />
            </Field>
            <label className="dw-check">
              <input type="checkbox" required />
              Κατανοώ ότι είναι demo και χρησιμοποιώ δοκιμαστικά στοιχεία.
            </label>
            <button className="dw-primary" type="submit">
              Αποστολή ενδιαφέροντος
            </button>
          </form>
        </Popup>
      )}
      {editing && staff && (
        <Popup
          title={editing.title ? "Επεξεργασία ακινήτου" : "Νέο ακίνητο"}
          close={() => setEditing(null)}
        >
          <form className="dw-form" onSubmit={submitListing}>
            <Field label="Τίτλος">
              <input
                name="title"
                required
                minLength={3}
                maxLength={160}
                defaultValue={editing.title}
              />
            </Field>
            <Field label="Περιοχή">
              <input
                name="location"
                required
                minLength={2}
                defaultValue={editing.location}
              />
            </Field>
            <div className="dw-two">
              <Field label="Τύπος">
                <select name="type" defaultValue={editing.type}>
                  {["Διαμέρισμα", "Μεζονέτα", "Βίλα", "Μονοκατοικία"].map(
                    (t) => (
                      <option key={t}>{t}</option>
                    ),
                  )}
                </select>
              </Field>
              <Field label="Συναλλαγή">
                <select name="transaction" defaultValue={editing.transaction}>
                  <option>Πώληση</option>
                  <option>Ενοικίαση</option>
                </select>
              </Field>
            </div>
            <div className="dw-two">
              <Field label="Τιμή (€)">
                <input
                  name="price"
                  type="number"
                  min="1"
                  max="100000000"
                  required
                  defaultValue={editing.price}
                />
              </Field>
              <Field label="Επιφάνεια (τ.μ.)">
                <input
                  name="size"
                  type="number"
                  min="1"
                  max="100000"
                  required
                  defaultValue={editing.size}
                />
              </Field>
            </div>
            <Field label="Υπνοδωμάτια">
              <input
                name="bedrooms"
                type="number"
                min="0"
                max="100"
                required
                defaultValue={editing.bedrooms}
              />
            </Field>
            <Field label="Περιγραφή">
              <textarea
                name="description"
                required
                minLength={10}
                maxLength={5000}
                defaultValue={editing.description}
              />
            </Field>
            <Field label="Κεντρική φωτογραφία (HTTPS URL)">
              <input
                name="image"
                type="url"
                pattern="https://.*"
                required
                defaultValue={editing.image}
              />
            </Field>
            <Field label="Επιπλέον φωτογραφίες (έως 8 HTTPS URLs, ένα ανά γραμμή)">
              <textarea
                name="gallery"
                defaultValue={editing.gallery.join("\n")}
              />
            </Field>
            <label className="dw-check">
              <input
                name="published"
                type="checkbox"
                defaultChecked={editing.published}
              />
              Δημοσίευση στον demo κατάλογο
            </label>
            <button className="dw-primary" type="submit">
              Αποθήκευση ακινήτου
            </button>
          </form>
        </Popup>
      )}
      {lead && staff && (
        <Popup title={lead.name} close={() => setLeadId(null)}>
          <p>
            {lead.email} {lead.phone && `· ${lead.phone}`}
          </p>
          <div className="dw-panel">
            <b>{selectedProperty?.title}</b>
            <p>{lead.message}</p>
            <small>
              Budget: {money(lead.budget)} · {lead.area} · {date(lead.created)}
            </small>
          </div>
          <div className="dw-two">
            <Field label="Στάδιο">
              <select
                value={lead.stage}
                onChange={(e) =>
                  act({
                    type: "updateLead",
                    id: lead.id,
                    stage: e.target.value as Lead["stage"],
                    agent: lead.agent,
                    at: now(),
                  })
                }
              >
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Ανάθεση">
              <select
                value={lead.agent}
                onChange={(e) =>
                  act({
                    type: "updateLead",
                    id: lead.id,
                    stage: lead.stage,
                    agent: e.target.value,
                    at: now(),
                  })
                }
              >
                {["Χωρίς ανάθεση", "Λουκάς Demo", "Σοφία Demo"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          </div>
          <details className="dw-panel">
            <summary>Επεξεργασία στοιχείων επαφής & αναζήτησης</summary>
            <form
              className="dw-form"
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                act({
                  type: "contact",
                  id: lead.id,
                  name: String(d.get("contactName")),
                  email: String(d.get("contactEmail")),
                  phone: String(d.get("contactPhone")),
                  budget: Number(d.get("contactBudget")),
                  area: String(d.get("contactArea")),
                  at: now(),
                });
                setMessage("Τα στοιχεία επαφής ενημερώθηκαν.");
              }}
            >
              <Field label="Όνομα επαφής">
                <input
                  name="contactName"
                  required
                  minLength={2}
                  defaultValue={lead.name}
                />
              </Field>
              <Field label="Email επαφής">
                <input
                  name="contactEmail"
                  required
                  type="email"
                  defaultValue={lead.email}
                />
              </Field>
              <Field label="Τηλέφωνο επαφής">
                <input
                  name="contactPhone"
                  maxLength={40}
                  defaultValue={lead.phone}
                />
              </Field>
              <Field label="Περιοχή αναζήτησης">
                <select name="contactArea" defaultValue={lead.area}>
                  {Array.from(
                    new Set([
                      lead.area,
                      ...state.properties.map((p) => p.location),
                    ]),
                  ).map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </Field>
              <Field label="Διαθέσιμο budget (€)">
                <input
                  name="contactBudget"
                  required
                  type="number"
                  min="0"
                  max="100000000"
                  defaultValue={lead.budget}
                />
              </Field>
              <button type="submit">Ενημέρωση επαφής</button>
            </form>
          </details>
          <h3>Σημειώσεις</h3>
          <form
            className="dw-form"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              act({
                type: "note",
                id: lead.id,
                text: String(d.get("note")),
                at: now(),
                noteId: uid(),
              });
              e.currentTarget.reset();
            }}
          >
            <Field label="Νέα σημείωση">
              <textarea name="note" required maxLength={2000} />
            </Field>
            <button type="submit">Προσθήκη σημείωσης</button>
          </form>
          {lead.notes.map((n) => (
            <p className="dw-note" key={n.id}>
              {n.text}
              <small>{date(n.at)}</small>
            </p>
          ))}
          <h3>Ραντεβού & follow-up</h3>
          <form className="dw-form" onSubmit={(e) => taskForm(e, lead)}>
            <Field label="Περιγραφή ενέργειας">
              <input name="title" required maxLength={160} />
            </Field>
            <div className="dw-two">
              <Field label="Είδος">
                <select name="kind">
                  <option>Επίσκεψη</option>
                  <option>Follow-up</option>
                  <option>Εργασία</option>
                </select>
              </Field>
              <Field label="Ημερομηνία / ώρα (τοπική)">
                <input type="datetime-local" name="at" required />
              </Field>
            </div>
            <button type="submit">Προγραμματισμός</button>
          </form>
          {tasks
            .filter((t) => t.leadId === lead.id)
            .map((t) => (
              <div className="dw-list-row" key={t.id}>
                <span>
                  {t.title}
                  <small>{date(t.at)}</small>
                </span>
                <button onClick={() => act({ type: "toggleTask", id: t.id })}>
                  {t.done ? "Επαναφορά" : "Ολοκλήρωση"}
                </button>
              </div>
            ))}
          <h3>Προσφορές</h3>
          <form
            className="dw-row"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              act({
                type: "offer",
                value: {
                  id: uid(),
                  leadId: lead.id,
                  amount: Number(d.get("amount")),
                  status: "Εκκρεμεί",
                },
              });
              e.currentTarget.reset();
            }}
          >
            <Field label="Ποσό προσφοράς (€)">
              <input
                name="amount"
                type="number"
                min="1"
                max="100000000"
                required
              />
            </Field>
            <button type="submit">Καταχώριση</button>
          </form>
          {state.offers
            .filter((o) => o.leadId === lead.id)
            .map((o) => (
              <div className="dw-row" key={o.id}>
                <b>{money(o.amount)}</b>
                <select
                  aria-label={`Κατάσταση προσφοράς ${money(o.amount)}`}
                  value={o.status}
                  onChange={(e) =>
                    act({
                      type: "offer",
                      value: {
                        ...o,
                        status: e.target.value as Offer["status"],
                      },
                    })
                  }
                >
                  <option>Εκκρεμεί</option>
                  <option>Αποδεκτή</option>
                  <option>Απορρίφθηκε</option>
                </select>
              </div>
            ))}
          <h3>Προτεινόμενα ακίνητα</h3>
          {state.properties
            .filter(
              (p) =>
                p.published &&
                p.price <= lead.budget &&
                p.location === lead.area,
            )
            .map((p) => (
              <p key={p.id}>
                {p.title} · {money(p.price)}
              </p>
            ))}
          {!state.properties.some(
            (p) =>
              p.published && p.price <= lead.budget && p.location === lead.area,
          ) && <p>Δεν βρέθηκαν ακίνητα στην ίδια περιοχή εντός budget.</p>}
          <h3>Δοκιμαστικό email</h3>
          <form
            className="dw-form"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              act({
                type: "email",
                value: {
                  id: uid(),
                  to: lead.email,
                  subject: String(d.get("subject")),
                  body: String(d.get("body")),
                  at: now(),
                },
              });
              e.currentTarget.reset();
              setMessage(
                "Το μήνυμα αποθηκεύτηκε στο δοκιμαστικό inbox. Δεν στάλθηκε email.",
              );
            }}
          >
            <Field label="Θέμα">
              <input name="subject" required maxLength={160} />
            </Field>
            <Field label="Μήνυμα">
              <textarea name="body" required maxLength={2000} />
            </Field>
            <button type="submit">Καταγραφή στο demo inbox</button>
          </form>
          <h3>Ιστορικό</h3>
          {lead.history.map((h, i) => (
            <p className="dw-note" key={i}>
              {h.text}
              <small>{date(h.at)}</small>
            </p>
          ))}
        </Popup>
      )}
    </main>
  );
}
