import Link from "next/link";
import { requireStaff } from "@/lib/crm-auth";
import type { Row } from "@/lib/listing";
import Listings from "./listings";

export default async function PropertyAdmin({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { client } = await requireStaff();
  const n = Number((await searchParams).page);
  const page = Number.isSafeInteger(n) && n > 0 && n < 100000 ? n : 1;
  const { data, count, error } = await client
    .from("properties")
    .select("id,slug,details,published,revision", { count: "exact" })
    .order("id", { ascending: false })
    .range((page - 1) * 24, page * 24 - 1);
  if (error) throw Error("Αδυναμία φόρτωσης ακινήτων");
  return (
    <>
      <Link href="/admin" className="ml-5 underline">
        Αιτήματα πελατών
      </Link>
      <Listings key={page} rows={data as Row[]} total={count ?? 0} />
      <nav className="flex gap-6 py-6 underline">
        {page > 1 && <Link href={"?page=" + (page - 1)}>Προηγούμενα</Link>}
        {(count ?? 0) > page * 24 && (
          <Link href={"?page=" + (page + 1)}>Επόμενα</Link>
        )}
      </nav>
    </>
  );
}
