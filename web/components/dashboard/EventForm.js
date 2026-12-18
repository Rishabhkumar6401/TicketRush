"use client";
// Create or edit an event. The card on the right shows how buyers will see it, as you type.
import { useState } from "react";
import { Check } from "lucide-react";
import { fromLocalInputValue, slugify, toLocalInputValue } from "@/lib/format";
import { cx } from "@/lib/cx";
import { EventCard } from "../EventCard";
import { Button } from "../ui/Button";
import { Field, Input, Textarea } from "../ui/Field";

const COVERS = [
  null, // generated poster
  "/images/crowd-hands.webp",
  "/images/lasers.webp",
  "/images/stage-lights.webp",
  "/images/auditorium.webp",
  "/images/crowd-green.webp",
  "/images/phone-concert.webp",
];

export function EventForm({ initial = {}, onSubmit, submitText, orgSlug }) {
  const [form, setForm] = useState({
    title: initial.title || "",
    slug: initial.slug || "",
    venue: initial.venue || "",
    description: initial.description || "",
    starts_at: toLocalInputValue(initial.starts_at),
    ends_at: toLocalInputValue(initial.ends_at),
    cover_image_url: initial.cover_image_url ?? null,
  });
  const [slugEdited, setSlugEdited] = useState(Boolean(initial.slug));
  const [customCover, setCustomCover] = useState(
    initial.cover_image_url && !COVERS.includes(initial.cover_image_url) ? initial.cover_image_url : "",
  );
  const [saving, setSaving] = useState(false);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        ...form,
        starts_at: fromLocalInputValue(form.starts_at),
        ends_at: fromLocalInputValue(form.ends_at),
      });
    } finally {
      setSaving(false);
    }
  }

  const preview = {
    ...form,
    slug: form.slug || "preview",
    title: form.title || "Your event title",
    starts_at: fromLocalInputValue(form.starts_at) || new Date(Date.now() + 14 * 86400000).toISOString(),
    from_price_paise: null,
  };

  return (
    <form onSubmit={submit} className="grid gap-10 xl:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <Field label="Title">
          <Input
            required
            maxLength={200}
            value={form.title}
            placeholder="Spring Fest 2027: Day Pass"
            onChange={(e) => {
              set("title", e.target.value);
              if (!slugEdited) set("slug", slugify(e.target.value));
            }}
          />
        </Field>
        <Field label="Link" hint={`/o/${orgSlug}/${form.slug || "your-event"}`}>
          <Input
            required
            minLength={3}
            maxLength={60}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={form.slug}
            className="font-mono"
            onChange={(e) => {
              setSlugEdited(true);
              set("slug", e.target.value.toLowerCase());
            }}
          />
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Starts (India time)">
            <Input type="datetime-local" required value={form.starts_at} onChange={(e) => set("starts_at", e.target.value)} />
          </Field>
          <Field label="Ends (India time)">
            <Input type="datetime-local" required value={form.ends_at} min={form.starts_at} onChange={(e) => set("ends_at", e.target.value)} />
          </Field>
        </div>
        <Field label="Venue">
          <Input maxLength={300} value={form.venue} placeholder="Main Campus Ground" onChange={(e) => set("venue", e.target.value)} />
        </Field>
        <Field label="Description">
          <Textarea maxLength={5000} rows={5} value={form.description} placeholder="What's happening, who's performing, what to bring." onChange={(e) => set("description", e.target.value)} />
        </Field>

        <div>
          <span className="label mb-2 block text-muted">Cover</span>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {COVERS.map((cover) => (
              <button
                key={cover || "generated"}
                type="button"
                onClick={() => {
                  set("cover_image_url", cover);
                  setCustomCover("");
                }}
                className={cx(
                  "relative aspect-square overflow-hidden rounded-md border-2 transition",
                  form.cover_image_url === cover ? "border-signal" : "border-transparent hover:border-ink",
                )}
              >
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" className="size-full object-cover" />
                ) : (
                  <span className="poster grid size-full place-items-center bg-signal text-lg leading-none text-ink">Poster</span>
                )}
                {form.cover_image_url === cover && (
                  <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-signal text-white"><Check className="size-3" /></span>
                )}
              </button>
            ))}
          </div>
          <Input
            className="mt-3"
            placeholder="Or paste an https:// image link"
            value={customCover}
            onChange={(e) => {
              setCustomCover(e.target.value);
              set("cover_image_url", e.target.value || null);
            }}
          />
        </div>

        <Button type="submit" size="lg" variant="signal" loading={saving}>{submitText}</Button>
      </div>

      <div className="xl:sticky xl:top-24 xl:self-start">
        <div className="label mb-3 text-muted">How buyers see it</div>
        <div className="pointer-events-none">
          <EventCard event={preview} orgSlug={orgSlug} />
        </div>
      </div>
    </form>
  );
}
