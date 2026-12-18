import { Suspense } from "react";
import { ManageEvent } from "./ManageEvent";

export default function Page() {
  return (
    <Suspense>
      <ManageEvent />
    </Suspense>
  );
}
