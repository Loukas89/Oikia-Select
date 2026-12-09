import { login } from "../actions";
import { crmKey, crmUrl } from "@/lib/crm-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <section className="mx-auto my-12 max-w-md rounded-3xl bg-white p-8">
      <h1 className="font-serif text-4xl">Είσοδος προσωπικού</h1>
      {(!crmKey || !crmUrl) ? <p className="mt-4">Η σύνδεση του CRM δεν έχει ρυθμιστεί.</p> : (
        <form action={login} className="mt-6 grid gap-4">
          <label className="grid gap-1">Email<Input required type="email" name="email" autoComplete="username" /></label>
          <label className="grid gap-1">Κωδικός<Input required type="password" name="password" autoComplete="current-password" /></label>
          {error && <p role="alert">Η είσοδος δεν ήταν δυνατή. Έλεγξε τα στοιχεία ή την πρόσβαση προσωπικού.</p>}
          <Button>Σύνδεση</Button>
        </form>
      )}
    </section>
  );
}
