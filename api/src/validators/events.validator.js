const { z } = require("zod");

const slug = z.string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes")
  .min(3)
  .max(60);

// With a timezone, e.g. 2027-02-14T18:00:00+05:30
const dateTime = z.iso.datetime({ offset: true });

const hasSomething = (body) => Object.keys(body).length > 0;

// A full https:// link, or one of the web app's own images ("/images/...").
const coverImageUrl = z.string()
  .max(500)
  .refine((value) => value.startsWith("https://") || value.startsWith("/images/"), "Use an https:// image link")
  .nullable();

// ---- events ----

const eventFields = {
  title: z.string().trim().min(1).max(200),
  slug,
  description: z.string().max(5000),
  venue: z.string().max(300),
  starts_at: dateTime,
  ends_at: dateTime,
  cover_image_url: coverImageUrl,
};

const createEventSchema = z
  .object({
    ...eventFields,
    description: eventFields.description.default(""),
    venue: eventFields.venue.default(""),
    cover_image_url: coverImageUrl.optional(),
  })
  .refine((event) => new Date(event.ends_at) > new Date(event.starts_at), {
    message: "Must end after it starts",
    path: ["ends_at"],
  });

// .strict() rejects fields we don't allow here, like "status".
const updateEventSchema = z.object(eventFields).partial().strict().refine(hasSomething, "Nothing to update");

const changeStatusSchema = z.object({
  status: z.enum(["published", "cancelled"]),
});

// ---- ticket types ----

const ticketTypeFields = {
  name: z.string().trim().min(1).max(100),
  price_paise: z.number().int().min(0).max(10_000_000), // up to ₹1,00,000
  capacity: z.number().int().min(1).max(1_000_000),
  sales_start_at: dateTime.nullable(),
  sales_end_at: dateTime.nullable(),
};

const createTicketTypeSchema = z.object({
  ...ticketTypeFields,
  sales_start_at: ticketTypeFields.sales_start_at.optional(),
  sales_end_at: ticketTypeFields.sales_end_at.optional(),
});

const updateTicketTypeSchema = z.object(ticketTypeFields).partial().strict().refine(hasSomething, "Nothing to update");

// ---- url params ----

const eventParams = z.object({
  orgId: z.uuid(),
  eventId: z.uuid(),
});

const ticketTypeParams = eventParams.extend({
  ticketTypeId: z.uuid(),
});

const publicOrgParams = z.object({
  orgSlug: z.string().min(1).max(60).toLowerCase(),
});

const publicEventParams = publicOrgParams.extend({
  eventSlug: z.string().min(1).max(60).toLowerCase(),
});

module.exports = {
  EVENT_EDITABLE_COLUMNS: Object.keys(eventFields),
  TICKET_TYPE_EDITABLE_COLUMNS: Object.keys(ticketTypeFields),
  createEventSchema,
  updateEventSchema,
  changeStatusSchema,
  createTicketTypeSchema,
  updateTicketTypeSchema,
  eventParams,
  ticketTypeParams,
  publicOrgParams,
  publicEventParams,
};
