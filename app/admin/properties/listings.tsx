"use client";
/* eslint-disable @next/next/no-img-element -- Staff previews need session cookies or browser blob URLs. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { Images, Plus, Star, X } from "lucide-react";
import { formatPrice } from "@/lib/properties";
import { prefix, stored, listingInput, type Row } from "@/lib/listing";
import { preparePhoto } from "@/lib/prepare-photo";
import { saveProperty, discardPhotos } from "./actions";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#173b3f] text-white px-5 py-3 disabled:opacity-60";
const field = "mt-1 w-full rounded-lg border border-slate-300 p-3 bg-white";
const preview = (src: string) =>
  stored(src) ? "/admin/photos?name=" + src.slice(prefix.length) : src;
type Photo = { url: string; blob?: Blob };
const fields = [
  ["title", "Τίτλος"],
  ["location", "Τοποθεσία"],
  ["area", "Ευρύτερη περιοχή"],
  ["energyClass", "Ενεργειακή κλάση"],
  ["price", "Τιμή (€)", 1, 1000000000],
  ["size", "Εμβαδόν (τ.μ.)", 1, 1000000],
  ["bedrooms", "Υπνοδωμάτια", 0, 100],
  ["bathrooms", "Μπάνια", 0, 100],
  ["year", "Έτος κατασκευής", 1500, 2100],
] as const;

export default function Listings({
  rows,
  total,
}: {
  rows: Row[];
  total: number;
}) {
  const [edit, setEdit] = useState<Row | null | "new">(null);
  const [message, setMessage] = useState("");
  const router = useRouter();
  if (edit)
    return (
      <Editor
        row={edit === "new" ? undefined : edit}
        close={(result) => {
          setEdit(null);
          setMessage(result);
          if (result) {
            router.replace("/admin/properties");
            router.refresh();
          }
        }}
      />
    );
  return (
    <>
      <header className="flex flex-wrap justify-between items-center my-7 gap-4">
        <h1 className="text-4xl font-serif">Διαχείριση ακινήτων · {total}</h1>
        <button className={button} onClick={() => setEdit("new")}>
          <Plus />
          Νέο ακίνητο
        </button>
      </header>
      {message && (
        <p role="status" className="mb-5 rounded-xl bg-emerald-100 p-4">
          {message}
        </p>
      )}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <article
            key={r.id}
            className="rounded-2xl bg-white overflow-hidden shadow-sm"
          >
            <img
              src={preview(r.details.image)}
              alt=""
              loading="lazy"
              className="aspect-video w-full object-cover"
            />
            <div className="p-5">
              <p className="text-sm">
                {r.published ? "Δημοσιευμένο" : "Προσχέδιο"} · #{r.id}
              </p>
              <h2 className="text-2xl font-serif my-2">{r.details.title}</h2>
              <p>
                {r.details.location} ·{" "}
                {formatPrice({ ...r.details, id: r.id, slug: r.slug })}
              </p>
              <div className="flex gap-4 items-center mt-4">
                <button className={button} onClick={() => setEdit(r)}>
                  Επεξεργασία
                </button>
                {r.published && (
                  <Link className="underline" href={"/properties/" + r.slug}>
                    Προβολή
                  </Link>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}

function Editor({ row, close }: { row?: Row; close: (s: string) => void }) {
  const d = row?.details;
  const [photos, setPhotos] = useState<Photo[]>(() =>
    d ? [d.image, ...d.gallery].map((url) => ({ url })) : [],
  );
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const list = urls.current;
    return () => list.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  async function add(files: File[]) {
    if (busy) return;
    const next = [...photos],
      errors: string[] = [];
    for (const file of files) {
      if (next.length >= 9) {
        errors.push("Μέγιστο όριο 9 φωτογραφιών.");
        break;
      }
      setBusy("Προετοιμασία φωτογραφιών…");
      try {
        const blob = await preparePhoto(file);
        if (blob.size > 3145728) throw Error("Επίλεξε μικρότερη φωτογραφία.");
        const url = URL.createObjectURL(blob);
        urls.current.add(url);
        next.push({ url, blob });
      } catch (e) {
        errors.push(
          file.name +
            ": " +
            (e instanceof Error ? e.message : "Αποτυχία ανάγνωσης"),
        );
      }
    }
    setPhotos(next);
    setBusy("");
    setError(errors.join(" "));
  }
  return (
    <form
      className="mt-6 bg-white rounded-2xl p-5 md:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const data = new FormData(e.currentTarget);
        if (!photos.length)
          return setError("Πρόσθεσε τουλάχιστον μία φωτογραφία.");
        const uploaded: string[] = [];
        setBusy("Αποθήκευση…");
        setError("");
        try {
          const links: string[] = [];
          for (const photo of photos) {
            if (!photo.blob) {
              links.push(photo.url);
              continue;
            }
            setBusy(
              "Μεταφόρτωση φωτογραφίας " +
                (links.length + 1) +
                " / " +
                photos.length,
            );
            const response = await fetch("/admin/photos", {
              method: "POST",
              headers: { "Content-Type": "image/jpeg", "X-Oikia-Upload": "1" },
              body: photo.blob,
              redirect: "error",
            });
            if (!response.ok)
              throw Error("Δεν ανέβηκε η φωτογραφία. Έλεγξε τη σύνδεσή σου.");
            const { path } = await response.json();
            uploaded.push(path);
            links.push(path);
          }
          setBusy("Αποθήκευση ακινήτου…");
          const published = data.has("published");
          const input = listingInput.safeParse({
            id: row?.id ?? null,
            revision: row?.revision ?? null,
            published,
            details: {
              ...Object.fromEntries(
                fields.map(([key, , min]) => [
                  key,
                  min === undefined ? data.get(key) : Number(data.get(key)),
                ]),
              ),
              type: data.get("type"),
              transaction: data.get("transaction"),
              description: data.get("description"),
              featured: data.has("featured"),
              features: String(data.get("features"))
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean),
              image: links[0],
              gallery: links.slice(1),
            },
          });
          if (!input.success)
            throw Error(
              "Έλεγξε το πεδίο: " + input.error.issues[0].path.at(-1),
            );
          const result = await saveProperty(input.data);
          if (result.error) throw Error(result.error);
          close(
            published
              ? "Το ακίνητο δημοσιεύτηκε."
              : "Αποθηκεύτηκε ως προσχέδιο. Δεν εμφανίζεται στον κατάλογο.",
          );
        } catch (e) {
          if (uploaded.length) await discardPhotos(uploaded).catch(() => {});
          setError(e instanceof Error ? e.message : "Η αποθήκευση απέτυχε.");
          setBusy("");
        }
      }}
    >
      <fieldset disabled={!!busy} className="min-w-0 space-y-6">
        <legend className="text-3xl font-serif">
          {row ? "Επεξεργασία ακινήτου #" + row.id : "Νέο ακίνητο"}
        </legend>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {fields.map(([name, label, min, max]) => (
            <label key={name}>
              {label}
              <input
                className={field}
                required
                name={name}
                defaultValue={d?.[name]}
                type={min === undefined ? "text" : "number"}
                min={min}
                max={max}
                minLength={name === "energyClass" ? 1 : 2}
                maxLength={name === "energyClass" ? 20 : 160}
                step={name === "size" || name === "price" ? "0.01" : undefined}
              />
            </label>
          ))}
          <label>
            Τύπος
            <select name="type" className={field} defaultValue={d?.type}>
              {["Διαμέρισμα", "Μεζονέτα", "Βίλα", "Μονοκατοικία"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Συναλλαγή
            <select
              className={field}
              name="transaction"
              defaultValue={d?.transaction}
            >
              <option>Πώληση</option>
              <option>Ενοικίαση</option>
            </select>
          </label>
        </div>
        <label className="block">
          Περιγραφή
          <textarea
            name="description"
            rows={4}
            className={field}
            required
            minLength={10}
            maxLength={5000}
            defaultValue={d?.description}
          />
        </label>
        <label className="block">
          Χαρακτηριστικά (χωρισμένα με κόμμα)
          <input
            name="features"
            className={field}
            defaultValue={d?.features.join(", ")}
          />
        </label>
        <section>
          <h2 className="text-xl font-semibold mb-3">
            Φωτογραφίες · {photos.length}/9
          </h2>
          <input
            hidden
            ref={picker}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
            onChange={(e) => {
              void add(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className={
              "w-full flex flex-col gap-2 items-center rounded-xl border-2 border-dashed py-7 px-3 " +
              (drag ? "bg-emerald-100" : "bg-slate-50")
            }
            onClick={() => picker.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              void add(Array.from(e.dataTransfer.files));
            }}
          >
            <Images />
            <strong>Επιλογή φωτογραφιών</strong>ή σύρε και άφησε αρχεία εδώ ·
            έως 20 MB ανά αρχείο
          </button>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            {photos.map((p, i) => (
              <div key={p.url + i} className="relative">
                <img
                  className="rounded-xl aspect-[4/3] object-cover w-full"
                  src={preview(p.url)}
                  alt={"Φωτογραφία " + (i + 1)}
                />
                <button
                  type="button"
                  className="absolute top-1 right-1 rounded-full bg-white p-2.5"
                  aria-label={"Αφαίρεση φωτογραφίας " + (i + 1)}
                  onClick={() => {
                    if (p.blob) {
                      URL.revokeObjectURL(p.url);
                      urls.current.delete(p.url);
                    }
                    setPhotos(photos.filter((_, j) => i !== j));
                  }}
                >
                  <X size={20} />
                </button>
                <button
                  type="button"
                  className="flex items-center justify-center gap-1 py-3 w-full"
                  aria-pressed={!i}
                  onClick={() =>
                    setPhotos([p, ...photos.filter((_, j) => i !== j)])
                  }
                >
                  <Star size={16} fill={i ? "none" : "currentColor"} />
                  {i ? "Ορισμός" : "Κεντρική"}
                </button>
              </div>
            ))}
          </div>
        </section>
        <label className="block">
          <input type="checkbox" name="featured" defaultChecked={d?.featured} />{" "}
          Προβολή στην αρχική σελίδα
        </label>
        <label className="block">
          <input
            type="checkbox"
            name="published"
            defaultChecked={row?.published}
          />{" "}
          Δημοσίευση στον κατάλογο
        </label>
        <p className="text-sm">
          Χωρίς δημοσίευση, το ακίνητο και οι φωτογραφίες του παραμένουν ορατά
          μόνο στους συνεργάτες.
        </p>
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-4">
          <button className={button} type="submit">
            {busy || "Αποθήκευση ακινήτου"}
          </button>
          <button type="button" onClick={() => close("")}>
            Ακύρωση
          </button>
        </div>
      </fieldset>
    </form>
  );
}
