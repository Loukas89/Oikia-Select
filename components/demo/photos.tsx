/* eslint-disable @next/next/no-img-element -- Local photos use short-lived browser object URLs. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Images, X, Star } from "lucide-react";
import {
  preparePhoto,
  readPhoto,
  removePhotos,
  writePhotos,
} from "./photo-store";
import { photoSchema, type Listing } from "@/lib/demo-workspace";

export function DemoImage({
  src,
  alt,
  className,
  blob,
  loading,
}: {
  src: string;
  alt: string;
  className?: string;
  blob?: Blob;
  loading?: "lazy" | "eager";
}) {
  const [loaded, setLoaded] = useState<{ id: string; url: string }>();
  useEffect(() => {
    if (!src.startsWith("photo:")) return;
    let active = true;
    let url: string | undefined;
    (async () => {
      const file = blob ?? (await readPhoto(src));
      if (!active) return;
      if (file) url = URL.createObjectURL(file);
      setLoaded({ id: src, url: url ?? "/og.png" });
    })().catch(() => {
      if (active) setLoaded({ id: src, url: "/og.png" });
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src, blob]);
  const resolved = src.startsWith("photo:")
    ? loaded?.id === src
      ? loaded.url
      : undefined
    : src;
  return (
    <img
      src={resolved}
      alt={alt}
      loading={loading}
      className={className}
      onError={(e) => {
        if (e.currentTarget.getAttribute("src") !== "/og.png")
          e.currentTarget.src = "/og.png";
      }}
    />
  );
}

export function ListingForm({
  listing,
  children,
  save,
}: {
  listing: Listing;
  children: ReactNode;
  save: (form: FormData, photos: string[]) => void;
}) {
  const original = listing.title ? [listing.image, ...listing.gallery] : [];
  const [photos, setPhotos] = useState(original);
  const [staged,setStaged] = useState(new Map<string, Blob>());
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);

  async function add(files: File[]) {
    if (busy || saving || !files.length) return;
    setError("");
    const batch = new Map(staged);
    const next = [...photos],
      errors: string[] = [];
    for (const file of files) {
      if (next.length >= 9) {
        errors.push("Όριο 9 φωτογραφιών. Δεν προστέθηκαν τα υπόλοιπα αρχεία.");
        break;
      }
      setBusy("Επεξεργασία: " + file.name);
      try {
        const blob = await preparePhoto(file);
        const id = "photo:" + crypto.randomUUID();
        batch.set(id, blob);
        next.push(id);
      } catch (err) {
        errors.push(
          file.name +
            ": " +
            (err instanceof Error ? err.message : "Αδυναμία ανάγνωσης."),
        );
      }
    }
    setStaged(batch);
    setPhotos(next);
    setError(errors.join(" "));
    setBusy("");
  }

  function addLinks() {
    const urls = link.trim().split(/\s+/);
    if (
      urls.some(
        (url) =>
          !url.startsWith("https://") || !photoSchema.safeParse(url).success,
      )
    )
      return setError("Χρησιμοποίησε έγκυρους συνδέσμους HTTPS.");
    if (photos.length + urls.length > 9)
      return setError("Επιτρέπονται έως 9 φωτογραφίες.");
    setPhotos([...photos, ...urls]);
    setLink("");
    setError("");
  }

  return (
    <form
      className="dw-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || saving) return;
        if (link.trim())
          return setError("Πάτησε «Προσθήκη» ή καθάρισε το πεδίο συνδέσμων.");
        if (!photos.length)
          return setError("Πρόσθεσε τουλάχιστον μία φωτογραφία.");
        const element = e.currentTarget;
        const form = new FormData(element);
        setSaving(true);
        try {
          if (staged.size) await writePhotos(staged);
          if (!element.isConnected) throw Error();
          save(form, photos);
        } catch (err) {
          await removePhotos([...staged.keys()]).catch(() => {});
          setError(
            err instanceof Error && err.name === "ListingError"
              ? err.message
              : "Δεν έγινε αποθήκευση. Έλεγξε τον διαθέσιμο χώρο και τα δικαιώματα αποθήκευσης του browser.",
          );
          setSaving(false);
          return;
        }
        await removePhotos(original.filter((id) => !photos.includes(id))).catch(
          () => {},
        );
      }}
    >
      {children}
      <fieldset className="dw-uploads" disabled={!!busy || saving}>
        <legend>Φωτογραφίες · {photos.length}/9</legend>
        <input
          hidden
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
          aria-label="Αρχεία φωτογραφιών"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void add(files);
          }}
        />
        <button
          type="button"
          className="dw-drop"
          data-drag={drag}
          onClick={() => input.current?.click()}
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
          <Images size={28} />
          <strong>Επιλογή φωτογραφιών</strong>
          <span>ή σύρε και άφησε αρχεία εδώ</span>
        </button>
        <small>
          Έως 20 MB ανά αρχείο · JPEG, PNG, WebP, AVIF, HEIC όπου υποστηρίζεται.
          Αποθήκευση μόνο σε αυτόν τον browser.
        </small>
        <div role="status">{busy}</div>
        <div className="dw-previews">
          {photos.map((src, i) => (
            <div key={src + i}>
              <DemoImage
                src={src}
                blob={staged.get(src)}
                alt={"Φωτογραφία " + (i + 1)}
              />
              <button
                type="button"
                aria-label={"Αφαίρεση φωτογραφίας " + (i + 1)}
                onClick={() => {
                  const remaining = new Map(staged);
                  remaining.delete(src);
                  setStaged(remaining);
                  setPhotos(photos.filter((_, j) => i !== j));
                  setError("");
                }}
              >
                <X size={18} />
              </button>
              <button
                type="button"
                aria-pressed={i === 0}
                aria-label={"Κεντρική φωτογραφία " + (i + 1)}
                onClick={() =>
                  setPhotos([src, ...photos.filter((_, j) => i !== j)])
                }
              >
                <Star size={16} fill={i === 0 ? "currentColor" : "none"} />
                {i === 0 ? "Κεντρική" : "Ορισμός"}
              </button>
            </div>
          ))}
        </div>
        <details>
          <summary>Προσθήκη μέσω συνδέσμου</summary>
          <textarea
            value={link}
            onChange={(e) => setLink(e.target.value)}
            aria-label="Σύνδεσμοι HTTPS"
            placeholder="Ένας σύνδεσμος HTTPS ανά γραμμή"
          />
          <button type="button" onClick={addLinks}>
            Προσθήκη
          </button>
        </details>
      </fieldset>
      <label className="dw-check">
        <input
          name="published"
          type="checkbox"
          defaultChecked={listing.published}
        />
        Δημοσίευση στον demo κατάλογο
      </label>
      {error && (
        <div role="alert" className="dw-error">
          {error}
        </div>
      )}
      <button className="dw-primary" disabled={!!busy || saving} type="submit">
        {saving ? "Αποθήκευση…" : "Αποθήκευση ακινήτου"}
      </button>
    </form>
  );
}
