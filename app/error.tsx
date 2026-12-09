"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-20">
      <h1 className="font-serif text-4xl text-[#102f35]">Η σελίδα δεν είναι διαθέσιμη προσωρινά</h1>
      <p className="mt-4 text-[#607277]">Δοκίμασε ξανά σε λίγο.</p>
      <Button className="mt-6" onClick={reset}>Δοκίμασε ξανά</Button>
    </main>
  );
}
