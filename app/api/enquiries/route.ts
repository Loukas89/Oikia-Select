import { z } from "zod";
import { findProperty } from "@/lib/property-catalog";
import { crmEnquiriesEnabled, enquiriesEnabled, siteUrl } from "@/lib/site-settings";

const name = z.string().trim().min(2).max(100);
const enquiry = z.object({
  requestId: z.string().uuid(),
  firstName: name.optional(),
  lastName: name.optional(),
  fullName: name.optional(),
  email: z.string().trim().max(254).email(),
  phone: z.string().trim().max(32).optional(),
  message: z.string().trim().min(5).max(3000),
  contactReason: z.enum(["property-search", "property-listing", "investment", "other"]).optional(),
  propertySlug: z.string().max(160).optional(),
  privacyConsent: z.literal("on"),
  website: z.literal(""),
}).refine((data) => data.propertySlug ? Boolean(data.fullName) :
  Boolean(data.firstName && data.lastName && data.contactReason));

export async function POST(request: Request) {
  if (!enquiriesEnabled) {
    return Response.json({ accepted: false }, { status: 503 });
  }

  const origin = request.headers.get("origin");
  const expectedOrigin = siteUrl
    ? new URL(siteUrl).origin
    : `${new URL(request.url).protocol}//${request.headers.get("host")}`;

  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      origin !== expectedOrigin) {
    return Response.json({ accepted: false }, { status: 403 });
  }

  const size = Number(request.headers.get("content-length"));
  if (!Number.isInteger(size) || size < 1 || size > 16_384) {
    return Response.json({ accepted: false }, { status: 413 });
  }

  const parsed = enquiry.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ accepted: false }, { status: 400 });
  }

  const { propertySlug, website: _website, ...data } = parsed.data;
  void _website;
  try {
    const property = propertySlug ? await findProperty(propertySlug) : undefined;
    if (propertySlug && !property) {
      return Response.json({ accepted: false }, { status: 404 });
    }

    if (crmEnquiriesEnabled) {
      const endpoint = new URL("/rest/v1/rpc/capture_crm_enquiry", process.env.NEXT_PUBLIC_SUPABASE_URL);
      const result = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.OIKIA_CRM_SUPABASE_SECRET_KEY!,
        },
        body: JSON.stringify({
          request_id: data.requestId,
          contact_email: data.email,
          contact_name: data.fullName ?? `${data.firstName} ${data.lastName}`,
          contact_phone: data.phone ?? null,
          requested_property: property?.id ?? null,
          reference: property?.slug ?? null,
          request_reason: property ? "viewing" : data.contactReason,
          request_message: data.message,
        }),
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });
      return Response.json({ accepted: result.ok }, { status: result.ok ? 201 : 502 });
    }

    const destination = new URL(process.env.OIKIA_ENQUIRY_WEBHOOK_URL!);
    if (destination.protocol !== "https:") {
      return Response.json({ accepted: false }, { status: 503 });
    }

    const result = await fetch(destination, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OIKIA_ENQUIRY_WEBHOOK_TOKEN}`,
        "Idempotency-Key": data.requestId,
      },
      body: JSON.stringify({ ...data, property: property ? { id: property.id, slug: property.slug } : null }),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!result.ok) {
      return Response.json({ accepted: false }, { status: 502 });
    }

    return Response.json({ accepted: true }, { status: 201 });
  } catch {
    return Response.json({ accepted: false }, { status: 502 });
  }
}
