"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { PropertyCard } from "@/components/property-card";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import type { Property } from "@/lib/properties";

const transactions = ["Όλα", "Πώληση", "Ενοικίαση"];
const propertyTypes = ["Όλα", "Διαμέρισμα", "Μεζονέτα", "Βίλα", "Μονοκατοικία"];
const bedroomOptions = ["0", "1", "2", "3", "4"];
const sortOptions = ["featured", "price-low", "price-high"];

function readOption(value: string | null, options: string[], fallback: string) {
  return value !== null && options.includes(value) ? value : fallback;
}

export function PropertyExplorer({ properties }: { properties: Property[] }) {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const transaction = readOption(searchParams.get("transaction"), transactions, "Όλα");
  const type = readOption(searchParams.get("type"), propertyTypes, "Όλα");
  const bedrooms = readOption(searchParams.get("bedrooms"), bedroomOptions, "0");
  const sort = readOption(searchParams.get("sort"), sortOptions, "featured");

  function updateFilter(name: string, value: string, defaultValue = "") {
    const url = new URL(window.location.href);

    if (value === defaultValue) {
      url.searchParams.delete(name);
    } else {
      url.searchParams.set(name, value);
    }

    window.history.replaceState(null, "", url);
  }

  const filtered = useMemo(() => {
    const result = properties.filter((property) => {
      const searchableText =
        `${property.title} ${property.location} ${property.area}`;

      const matchesQuery = searchableText
        .toLocaleLowerCase("el")
        .includes(query.trim().toLocaleLowerCase("el"));

      const matchesTransaction =
        transaction === "Όλα" || property.transaction === transaction;

      const matchesType = type === "Όλα" || property.type === type;

      const matchesBedrooms = property.bedrooms >= Number(bedrooms);

      return (
        matchesQuery &&
        matchesTransaction &&
        matchesType &&
        matchesBedrooms
      );
    });

    return [...result].sort((a, b) => {
      if (sort === "price-low") {
        return a.price - b.price;
      }

      if (sort === "price-high") {
        return b.price - a.price;
      }

      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [properties, query, transaction, type, bedrooms, sort]);

  return (
    <>
      <div className="rounded-[1.5rem] border border-[#173b3f]/10 bg-white p-4 shadow-[0_20px_70px_rgba(16,47,53,0.08)] md:p-5">
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr_1fr]">
          <label className="relative block">
            <span className="sr-only">Αναζήτηση περιοχής</span>

            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#9a7247]" />

            <Input
              value={query}
              onChange={(event) => updateFilter("q", event.target.value)}
              placeholder="Περιοχή ή ακίνητο"
              className="h-12 rounded-xl border-[#d7cbbb] bg-[#fcfaf6] pl-10"
            />
          </label>

          <label>
            <span className="sr-only">Συναλλαγή</span>

            <NativeSelect
              value={transaction}
              onChange={(event) => updateFilter("transaction", event.target.value, "Όλα")}
              className="h-12 w-full rounded-xl border-[#d7cbbb] bg-[#fcfaf6]"
            >
              {transactions.map((option) => (
                <NativeSelectOption key={option}>{option}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>

          <label>
            <span className="sr-only">Τύπος</span>

            <NativeSelect
              value={type}
              onChange={(event) => updateFilter("type", event.target.value, "Όλα")}
              className="h-12 w-full rounded-xl border-[#d7cbbb] bg-[#fcfaf6]"
            >
              {propertyTypes.map((option) => (
                <NativeSelectOption key={option}>{option}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>

          <label>
            <span className="sr-only">Ελάχιστα υπνοδωμάτια</span>

            <NativeSelect
              value={bedrooms}
              onChange={(event) => updateFilter("bedrooms", event.target.value, "0")}
              className="h-12 w-full rounded-xl border-[#d7cbbb] bg-[#fcfaf6]"
            >
              <NativeSelectOption value="0">
                Υπνοδωμάτια
              </NativeSelectOption>
              <NativeSelectOption value="1">1+</NativeSelectOption>
              <NativeSelectOption value="2">2+</NativeSelectOption>
              <NativeSelectOption value="3">3+</NativeSelectOption>
              <NativeSelectOption value="4">4+</NativeSelectOption>
            </NativeSelect>
          </label>

          <label>
            <span className="sr-only">Ταξινόμηση</span>

            <NativeSelect
              value={sort}
              onChange={(event) => updateFilter("sort", event.target.value, "featured")}
              className="h-12 w-full rounded-xl border-[#d7cbbb] bg-[#fcfaf6]"
            >
              <NativeSelectOption value="featured">
                Προτεινόμενα
              </NativeSelectOption>
              <NativeSelectOption value="price-low">
                Τιμή: χαμηλότερη
              </NativeSelectOption>
              <NativeSelectOption value="price-high">
                Τιμή: υψηλότερη
              </NativeSelectOption>
            </NativeSelect>
          </label>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <p className="text-sm text-[#607277]">
          <strong className="text-[#173b3f]">{filtered.length}</strong>{" "}
          επιλεγμένα ακίνητα
        </p>

        <span className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#9a7247]">
          <SlidersHorizontal className="size-4" />
          Smart filters
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="mt-6 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((property, index) => (
            <PropertyCard
              key={property.id}
              property={property}
              eager={index === 0}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-dashed border-[#9a7247]/40 bg-[#f1eadf] p-12 text-center">
          <p className="font-serif text-2xl text-[#173b3f]">
            Δεν βρέθηκαν ακίνητα
          </p>

          <p className="mt-2 text-sm text-[#607277]">
            Δοκίμασε διαφορετική περιοχή ή λιγότερα φίλτρα.
          </p>
        </div>
      )}
    </>
  );
}