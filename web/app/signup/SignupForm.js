"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useNextPath } from "@/lib/useNextPath";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

export function SignupForm() {
  const auth = useAuth();
  const router = useRouter();
  const next = useNextPath();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const forOrganizer = next.startsWith("/dashboard");

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      await auth.signup(form);
      toast.success("Account created. Welcome to TicketRush!");
      router.replace(next);
    } catch (err) {
      toast.error(err.message);
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={forOrganizer ? "Start selling" : "Create your account"}
      subtitle={forOrganizer ? "Create an account, then set up your organization." : "Book tickets in seconds and keep them all in one place."}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Your name">
          <Input required autoComplete="name" value={form.name} onChange={update("name")} placeholder="Riya Sharma" />
        </Field>
        <Field label="Email">
          <Input type="email" required autoComplete="email" value={form.email} onChange={update("email")} placeholder="you@college.edu" />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <Input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={update("password")} placeholder="••••••••" />
        </Field>
        <Button type="submit" loading={loading} size="lg" className="w-full">
          Create account <ArrowRight className="size-4" />
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4 hover:text-signal">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
