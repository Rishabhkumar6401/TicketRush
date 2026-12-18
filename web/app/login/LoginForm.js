"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Store, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useNextPath } from "@/lib/useNextPath";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

const DEMO_PASSWORD = "rush-demo-2027";

export function LoginForm() {
  const auth = useAuth();
  const router = useRouter();
  const next = useNextPath();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function logIn(credentials, goTo = next) {
    setLoading(true);
    try {
      const me = await auth.login(credentials);
      toast.success(`Welcome back, ${me.user.name.split(" ")[0]}!`);
      router.replace(goTo);
    } catch (err) {
      toast.error(err.message);
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to see your tickets or run your events.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          logIn({ email, password });
        }}
        className="space-y-4"
      >
        <Field label="Email">
          <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
        </Field>
        <Field label="Password">
          <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </Field>
        <Button type="submit" loading={loading} size="lg" className="w-full">
          Log in <ArrowRight className="size-4" />
        </Button>
      </form>

      <div className="label my-7 flex items-center gap-3 text-faint">
        <span className="h-px flex-1 bg-line" /> or try the demo <span className="h-px flex-1 bg-line" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <DemoButton
          icon={Store}
          label="Organizer"
          onClick={() => logIn({ email: "organizer@example.com", password: DEMO_PASSWORD }, next === "/tickets" ? "/dashboard" : next)}
        />
        <DemoButton icon={User} label="Buyer" onClick={() => logIn({ email: "buyer@example.com", password: DEMO_PASSWORD })} />
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        New here?{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-semibold text-ink underline decoration-signal decoration-2 underline-offset-4 hover:text-signal">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

function DemoButton({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-3 rounded-md border border-ink bg-card p-3 text-left transition hover:bg-ink hover:text-white"
    >
      <span className="grid size-9 place-items-center rounded-md bg-signal text-white">
        <Icon className="size-4" />
      </span>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs opacity-60">One click</span>
      </span>
    </button>
  );
}
