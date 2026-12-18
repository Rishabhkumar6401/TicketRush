"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { UserPlus, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useOrg } from "@/lib/useOrg";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";

const ROLES = {
  owner: { text: "Owner", can: "Everything, including refunds and the team" },
  staff: { text: "Staff", can: "Create and edit events, see orders" },
  scanner: { text: "Gate scanner", can: "Check tickets at the gate" },
};

export default function TeamPage() {
  const auth = useAuth();
  const { orgId, isOwner } = useOrg();
  const [members, setMembers] = useState(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const [adding, setAdding] = useState(false);

  const load = () => api(`/orgs/${orgId}/members`).then((data) => setMembers(data.members));

  useEffect(() => {
    load().catch(() => setMembers([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  async function add(event) {
    event.preventDefault();
    setAdding(true);
    try {
      await api(`/orgs/${orgId}/members`, { method: "POST", body: { email, role } });
      toast.success(`${email} added as ${ROLES[role].text.toLowerCase()}`);
      setEmail("");
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  }

  async function remove(member) {
    if (!window.confirm(`Remove ${member.name} from the team?`)) return;
    try {
      await api(`/orgs/${orgId}/members/${member.id}`, { method: "DELETE" });
      toast.success(`${member.name} removed`);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="People" title="Team" />

      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <div className="overflow-hidden rounded-lg border border-ink bg-card">
          {members === null ? (
            <div className="h-64 skeleton rounded-none" />
          ) : (
            <ul className="divide-y divide-line">
              {members.map((member, i) => (
                <motion.li
                  key={member.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-4 px-5 py-4"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink font-mono text-xs font-semibold text-white">
                    {member.name.split(/\s+/).map((word) => word[0]).slice(0, 2).join("").toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">
                      {member.name} {member.id === auth.user.id && <span className="text-sm font-normal text-muted">(you)</span>}
                    </div>
                    <div className="truncate text-sm text-muted">{member.email}</div>
                  </div>
                  <Badge tone={member.role === "owner" ? "ink" : "plain"}>{ROLES[member.role].text}</Badge>
                  {isOwner && member.id !== auth.user.id && (
                    <button onClick={() => remove(member)} aria-label="Remove" className="rounded p-1.5 text-faint hover:bg-stop/10 hover:text-stop">
                      <X className="size-4" />
                    </button>
                  )}
                </motion.li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          {isOwner ? (
            <form onSubmit={add} className="space-y-4 rounded-lg border border-ink bg-card p-5 shadow-[4px_4px_0_0_#111]">
              <h2 className="poster text-3xl">Add someone</h2>
              <Field label="Email" hint="They need a TicketRush account first.">
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="friend@college.edu" />
              </Field>
              <Field label="Role">
                <Select value={role} onChange={(e) => setRole(e.target.value)}>
                  {Object.entries(ROLES).map(([key, item]) => <option key={key} value={key}>{item.text}</option>)}
                </Select>
              </Field>
              <Button type="submit" variant="signal" className="w-full" loading={adding}><UserPlus className="size-4" /> Add to team</Button>
            </form>
          ) : (
            <p className="rounded-lg border border-line bg-card p-5 text-sm text-muted">Only owners can change the team.</p>
          )}

          <div className="rounded-lg border border-line bg-card p-5">
            <div className="label text-muted">Who can do what</div>
            <dl className="mt-3 space-y-3 text-sm">
              {Object.values(ROLES).map((item) => (
                <div key={item.text}>
                  <dt className="font-semibold">{item.text}</dt>
                  <dd className="text-muted">{item.can}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
