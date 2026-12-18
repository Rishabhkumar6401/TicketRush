import { EventPage } from "./EventPage";

export default async function Page({ params }) {
  const { orgSlug, eventSlug } = await params;
  return <EventPage orgSlug={orgSlug} eventSlug={eventSlug} />;
}
