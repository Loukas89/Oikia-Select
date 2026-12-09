export type Property = {
  id: number;
  slug: string;
  title: string;
  location: string;
  area: string;
  type: "Διαμέρισμα" | "Μεζονέτα" | "Βίλα" | "Μονοκατοικία";
  transaction: "Πώληση" | "Ενοικίαση";
  price: number;
  bedrooms: number;
  bathrooms: number;
  size: number;
  year: number;
  energyClass: string;
  featured?: boolean;
  image: string;
  gallery: string[];
  description: string;
  features: string[];
};

export const formatPrice = (property: Property) =>
  new Intl.NumberFormat("el-GR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(property.price) + (property.transaction === "Ενοικίαση" ? "/μήνα" : "");
