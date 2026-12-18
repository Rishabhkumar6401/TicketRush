import { Big_Shoulders, IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { DemoBar } from "@/components/DemoBar";
import "./globals.css";

const display = Big_Shoulders({ subsets: ["latin"], axes: ["opsz"], variable: "--font-big-shoulders", display: "swap", adjustFontFallback: false });
const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono", display: "swap" });

export const metadata = {
  title: { default: "TicketRush: open-source ticketing for the pass drop", template: "%s | TicketRush" },
  description:
    "Open-source ticketing for college fests, concerts and hackathons. Built for the minute sales open: no overselling, no double charges, signed QR tickets.",
};

export const viewport = { themeColor: "#f4f3ef" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh">
        <AuthProvider>
          <DemoBar />
          <Navbar />
          {children}
          <Toaster position="bottom-center" toastOptions={{ className: "!rounded-md !border-ink !font-sans" }} />
        </AuthProvider>
      </body>
    </html>
  );
}
