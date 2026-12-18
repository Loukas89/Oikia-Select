export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
export const isPublicSite = process.env.VERCEL_ENV !== "preview" &&
  process.env.OIKIA_PUBLIC_SITE === "true" && Boolean(siteUrl);
export const contact = {
  name: process.env.OIKIA_BUSINESS_NAME,
  phone: process.env.OIKIA_BUSINESS_PHONE,
  email: process.env.OIKIA_BUSINESS_EMAIL,
  address: process.env.OIKIA_BUSINESS_ADDRESS,
  privacyUrl: process.env.OIKIA_PRIVACY_URL,
};
export const crmEnquiriesEnabled = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.OIKIA_CRM_SUPABASE_SECRET_KEY,
);
export const enquiriesEnabled = Boolean(
  contact.privacyUrl && (crmEnquiriesEnabled ||
    (process.env.OIKIA_ENQUIRY_WEBHOOK_URL && process.env.OIKIA_ENQUIRY_WEBHOOK_TOKEN)),
);
