import sharp from "sharp";
import { requireStaff } from "@/lib/crm-auth";
import { bucket, photoName, prefix } from "@/lib/listing";

export async function GET(request: Request) {
  const { client } = await requireStaff();
  const name = new URL(request.url).searchParams.get("name") ?? "";
  if (!photoName.test(name)) return new Response(null, { status: 400 });
  const { data } = await client.storage.from(bucket).download(name);
  return new Response(data, {
    status: data ? 200 : 404,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: Request) {
  if (
    request.headers.get("x-oikia-upload") !== "1" ||
    request.headers.get("content-type") !== "image/jpeg"
  )
    return new Response(null, { status: 400 });
  const { client } = await requireStaff(true);
  const max = 3 * 1024 * 1024;
  const length = Number(request.headers.get("content-length"));
  if (!length || length > max) return new Response(null, { status: 413 });
  let bytes: Buffer;
  try {
    const input = Buffer.from(await request.arrayBuffer());
    if (input.length > max || input[0] !== 255 || input[1] !== 216)
      throw Error();
    bytes = await sharp(input, { limitInputPixels: 4000000 })
      .rotate()
      .resize(1800, 1800, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 88 })
      .toBuffer();
  } catch {
    return new Response(null, { status: 422 });
  }
  const name = crypto.randomUUID() + ".jpg";
  const { error } = await client.storage
    .from(bucket)
    .upload(name, bytes, { contentType: "image/jpeg", cacheControl: "0" });
  if (error) return new Response(null, { status: 502 });
  return Response.json({ path: prefix + name });
}
