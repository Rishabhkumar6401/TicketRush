import { ArrowRight } from "lucide-react";
import { Button } from "../ui/Button";
import { Reveal } from "../ui/Reveal";

export function Closing() {
  return (
    <section className="bg-signal text-ink">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-24 sm:px-6 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:py-28">
        <Reveal>
          <h2 className="poster text-7xl sm:text-8xl lg:text-[8.5rem]">Run your next drop here</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="text-lg">
            Create an organization in a minute and plug in your own Razorpay keys, so the money goes straight to you.
            Or open the demo dashboard and look around as an organizer.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/signup?next=/dashboard" size="lg">Create an organization <ArrowRight className="size-4" /></Button>
            <Button href="/login?next=/dashboard" size="lg" variant="outline">Open the demo dashboard</Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
