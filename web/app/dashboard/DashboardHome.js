"use client";
// /dashboard: open your first organization, or create one if you have none.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

export function DashboardHome() {
  const auth = useRequireAuth();
  const router = useRouter();

  useEffect(() => {
    if (auth.status === "authenticated" && auth.organizations.length > 0) {
      router.replace(`/dashboard/${auth.organizations[0].id}`);
    }
  }, [auth.status, auth.organizations, router]);

  if (auth.status !== "authenticated" || auth.organizations.length > 0) {
    return <main className="mx-auto max-w-6xl px-4 py-16"><div className="h-96 skeleton" /></main>;
  }
  return <CreateOrg />;
}

export function CreateOrg() {
  const auth = useRequireAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const { organization } = await api("/orgs", { method: "POST", body: { name, slug } });
      await auth.reload();
      toast.success(`${organization.name} is ready`);
      router.replace(`/dashboard/${organization.id}`);
    } catch (err) {
      toast.error(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <p className="label text-signal-dark">Step 1 of 2</p>
        <h1 className="poster mt-3 text-7xl">Set up your organization</h1>
        <p className="mt-4 max-w-md text-ink-soft">
          A college fest team, a club or a venue. Your events live under it, and you can invite staff and gate scanners.
        </p>
        <form onSubmit={submit} className="mt-10 max-w-md space-y-5">
          <Field label="Name">
            <Input
              required
              maxLength={120}
              value={name}
              placeholder="Techfest IIT Bombay"
              onChange={(e) => {
                setName(e.target.value);
                if (!slugEdited) setSlug(slugify(e.target.value).slice(0, 40));
              }}
            />
          </Field>
          <Field label="Public link" hint={`ticketrush.app/o/${slug || "your-org"}`}>
            <Input
              required
              minLength={3}
              maxLength={40}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(e.target.value.toLowerCase());
              }}
              className="font-mono"
            />
          </Field>
          <Button type="submit" size="lg" variant="signal" loading={saving}>
            Create organization <ArrowRight className="size-4" />
          </Button>
        </form>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, rotate: 4, y: 30 }}
        animate={{ opacity: 1, rotate: -2, y: 0 }}
        transition={{ type: "spring", stiffness: 80, damping: 14 }}
        className="self-center rounded-lg border border-ink bg-ink p-8 text-white shadow-[8px_8px_0_0_#ff4f1f]"
      >
        <p className="label text-white/50">Your public page</p>
        <p className="poster mt-4 text-6xl">{name || "Your organization"}</p>
        <p className="mt-2 font-mono text-sm text-signal">/o/{slug || "your-org"}</p>
        <div className="mt-8 grid grid-cols-3 gap-3">
          {["Events", "Tickets", "Gate"].map((word) => (
            <div key={word} className="rounded-md border border-stage-line p-3">
              <div className="h-12 rounded-sm bg-stage-2" />
              <div className="label mt-2 text-white/50">{word}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </main>
  );
}
