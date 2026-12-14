"use server";
import { requireStaff } from "@/lib/crm-auth";
import { bucket, listingInput, prefix, stored } from "@/lib/listing";
import { revalidatePath } from "next/cache";

export async function discardPhotos(paths: string[]) {
  const { client } = await requireStaff(true);
  const names = paths
    .slice(0, 9)
    .filter(stored)
    .map((s) => s.slice(prefix.length));
  // Storage RLS only permits removal of unreferenced objects.
  if (names.length) await client.storage.from(bucket).remove(names);
}

export async function saveProperty(input: unknown) {
  const { client } = await requireStaff(true);
  const result = listingInput.safeParse(input);
  if (!result.success)
    return { error: "Έλεγξε τα στοιχεία του ακινήτου και τις φωτογραφίες." };
  const { id, revision, details, published } = result.data;
  const photos = [details.image, ...details.gallery];
  const old = id
    ? (
        await client
          .from("properties")
          .select("details,revision")
          .eq("id", id)
          .maybeSingle()
      ).data
    : null;
  const conflict = "Το ακίνητο άλλαξε. Ανανέωσε τη σελίδα πριν συνεχίσεις.";
  if (id && (!old || old.revision !== revision)) return { error: conflict };
  const previous: string[] = old
    ? [old.details.image, ...old.details.gallery]
    : [];
  for (const url of photos.filter((s) => !previous.includes(s))) {
    if (!stored(url))
      return { error: "Χρησιμοποίησε φωτογραφίες από τη συσκευή σου." };
    const { data } = await client.storage
      .from(bucket)
      .exists(url.slice(prefix.length));
    if (!data) return { error: "Η φωτογραφία δεν βρέθηκε. Πρόσθεσέ την ξανά." };
  }
  const query = id
    ? client
        .from("properties")
        .update({ details, published })
        .eq("id", id)
        .eq("revision", revision)
    : client
        .from("properties")
        .insert({
          slug: "property-" + crypto.randomUUID(),
          details,
          published,
        });
  const { data, error } = await query.select("id").maybeSingle();
  if (error)
    return {
      error: "Η αποθήκευση απέτυχε. Έλεγξε τη σύνδεση και τα δικαιώματά σου.",
    };
  if (!data) return { error: conflict };
  const removed = previous
    .filter((s) => stored(s) && !photos.includes(s))
    .map((s) => s.slice(prefix.length));
  if (removed.length)
    await client.storage
      .from(bucket)
      .remove(removed)
      .catch(() => {});
  revalidatePath("/admin/properties");
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/properties/[slug]", "page");
  return { error: null };
}
