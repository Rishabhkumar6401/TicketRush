import { Hero } from "@/components/landing/Hero";
import { Ticker } from "@/components/landing/Ticker";
import { Walkthrough } from "@/components/landing/Walkthrough";
import { UseCases } from "@/components/landing/UseCases";
import { LoadTest } from "@/components/landing/LoadTest";
import { LiveEvents } from "@/components/landing/LiveEvents";
import { Closing } from "@/components/landing/Closing";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <main>
        <Hero />
        <Ticker />
        <Walkthrough />
        <UseCases />
        <LoadTest />
        <LiveEvents />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
