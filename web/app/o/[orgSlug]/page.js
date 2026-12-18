import { OrgPage } from "./OrgPage";

export default async function Page({ params }) {
  const { orgSlug } = await params;
  return <OrgPage orgSlug={orgSlug} />;
}
