export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
export const isPublicSite = process.env.OIKIA_PUBLIC_SITE === "true" && Boolean(siteUrl);
export const contact = {
  name: process.env.OIKIA_BUSINESS_NAME,
  phone: process.env.OIKIA_BUSINESS_PHONE,
  email: process.env.OIKIA_BUSINESS_EMAIL,
  address: process.env.OIKIA_BUSINESS_ADDRESS,
  privacyUrl: process.env.OIKIA_PRIVACY_URL,
};
export const enquiriesEnabled = Boolean(
  process.env.OIKIA_ENQUIRY_WEBHOOK_URL &&
    process.env.OIKIA_ENQUIRY_WEBHOOK_TOKEN &&
    contact.privacyUrl,
);
