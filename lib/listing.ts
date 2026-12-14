import { z } from "zod";

export const prefix = "/api/property-photos/";
export const photoName = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.jpg$/;
export const bucket = "property-photos";
export const stored = (s: string) =>
  s.startsWith(prefix) && photoName.test(s.slice(prefix.length));
const image = z
  .string()
  .max(2048)
  .refine(
    (s) => stored(s) || /^https:\/\/images\.unsplash\.com\/[^\s]+$/.test(s),
  );
const text = z.string().trim().min(2).max(160);
export const detailsSchema = z.object({
  title: text,
  location: text,
  area: text,
  transaction: z.enum(["Πώληση", "Ενοικίαση"]),
  type: z.enum(["Διαμέρισμα", "Μεζονέτα", "Βίλα", "Μονοκατοικία"]),
  price: z.number().positive().max(1e9),
  size: z.number().positive().max(1e6),
  bedrooms: z.number().int().min(0).max(100),
  bathrooms: z.number().int().min(0).max(100),
  year: z.number().int().min(1500).max(2100),
  energyClass: z.string().trim().min(1).max(20),
  description: z.string().trim().min(10).max(5000),
  features: z.array(z.string().trim().min(1).max(120)).max(40),
  image,
  gallery: z.array(image).max(8),
  featured: z.boolean().default(false),
});
export const listingInput = z.object({
  id: z.number().int().positive().nullable(),
  revision: z.number().int().positive().nullable(),
  published: z.boolean(),
  details: detailsSchema,
});
export type Row = {
  id: number;
  slug: string;
  published: boolean;
  revision: number;
  details: z.infer<typeof detailsSchema>;
};
