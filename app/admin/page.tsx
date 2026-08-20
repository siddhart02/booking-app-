"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RoomsPanel } from "@/components/admin/RoomsPanel";
import { SlotsPanel } from "@/components/admin/SlotsPanel";
import { BookingsPanel } from "@/components/admin/BookingsPanel";

type Tab = "rooms" | "slots" | "bookings";

const TABS: { key: Tab; label: string }[] = [
  { key: "bookings", label: "Bookings" },
  { key: "rooms", label: "Rooms" },
  { key: "slots", label: "Slots" },
];

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("bookings");
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <>
      <SiteHeader />
      <main className="flex-grow w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-12 md:py-16">
        <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface">
            Admin Dashboard
          </h1>
          <button className="btn-secondary" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>

        <div className="flex gap-2 border-b border-outline-variant mb-8">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-3 font-label-md text-label-md border-b-2 transition-colors ${
                tab === t.key
                  ? "border-secondary text-secondary"
                  : "border-transparent text-on-surface-variant hover:text-secondary"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "bookings" && <BookingsPanel />}
        {tab === "rooms" && <RoomsPanel />}
        {tab === "slots" && <SlotsPanel />}
      </main>
      <SiteFooter />
    </>
  );
}
