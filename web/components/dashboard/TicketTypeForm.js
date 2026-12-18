"use client";
// Add or edit a ticket type. Price is typed in rupees and sent as paise.
import { useState } from "react";
import { fromLocalInputValue, toLocalInputValue } from "@/lib/format";
import { Button } from "../ui/Button";
import { Field, Input } from "../ui/Field";

export function TicketTypeForm({ initial = {}, minCapacity = 1, onSubmit, submitText }) {
  const [form, setForm] = useState({
    name: initial.name || "",
    price: initial.price_paise !== undefined ? String(initial.price_paise / 100) : "",
    capacity: initial.capacity ? String(initial.capacity) : "",
    sales_start_at: toLocalInputValue(initial.sales_start_at),
    sales_end_at: toLocalInputValue(initial.sales_end_at),
  });
  const [saving, setSaving] = useState(false);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        name: form.name,
        price_paise: Math.round(Number(form.price || 0) * 100),
        capacity: Number(form.capacity),
        sales_start_at: fromLocalInputValue(form.sales_start_at),
        sales_end_at: fromLocalInputValue(form.sales_end_at),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Name">
        <Input required maxLength={100} value={form.name} onChange={set("name")} placeholder="General pass" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Price (₹)" hint="0 for free">
          <Input required type="number" min="0" max="100000" step="1" value={form.price} onChange={set("price")} placeholder="199" />
        </Field>
        <Field label="Seats" hint={minCapacity > 1 ? `At least ${minCapacity} (already taken)` : undefined}>
          <Input required type="number" min={minCapacity} max="1000000" value={form.capacity} onChange={set("capacity")} placeholder="500" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Sales open" hint="Empty: right away">
          <Input type="datetime-local" value={form.sales_start_at} onChange={set("sales_start_at")} />
        </Field>
        <Field label="Sales close" hint="Empty: until the event">
          <Input type="datetime-local" value={form.sales_end_at} onChange={set("sales_end_at")} />
        </Field>
      </div>
      <Button type="submit" variant="signal" className="w-full" loading={saving}>{submitText}</Button>
    </form>
  );
}
