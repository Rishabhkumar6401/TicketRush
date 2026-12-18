"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useOrg } from "@/lib/useOrg";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EventForm } from "@/components/dashboard/EventForm";

export default function NewEventPage() {
  const router = useRouter();
  const { orgId, org } = useOrg();

  async function create(values) {
    try {
      const { event } = await api(`/orgs/${orgId}/events`, { method: "POST", body: values });
      toast.success("Event created as a draft. Add ticket types next.");
      router.push(`/dashboard/${orgId}/events/${event.id}?tab=tickets`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Step 1: details. Step 2: tickets. Step 3: publish." title="New event" />
      <EventForm onSubmit={create} submitText="Create draft" orgSlug={org.slug} />
    </div>
  );
}
