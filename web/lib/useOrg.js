"use client";
// The organization in the URL (/dashboard/<orgId>/...) and what my role lets me do there.
import { useParams } from "next/navigation";
import { useAuth } from "./auth";

export function useOrg() {
  const { orgId } = useParams();
  const auth = useAuth();
  const org = auth.organizations.find((item) => item.id === orgId) || null;
  const role = org?.role;

  return {
    orgId,
    org,
    role,
    canEdit: role === "owner" || role === "staff", // same rule as canEditOrg in the API
    isOwner: role === "owner",                    // refunds and team changes
  };
}
