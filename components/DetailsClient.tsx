"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ErrorBanner } from "@/components/StatusBanner";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { Room } from "@/lib/types";

const ROOM_ICON: Record<string, string> = {
  Alpha: "groups",
  Beta: "chair",
  Gamma: "meeting_room",
};

export function DetailsClient({
  email,
  initialName,
}: {
  email: string;
  initialName: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [savingName, setSavingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/rooms")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load rooms");
        return res.json();
      })
      .then((data) => setRooms(data.rooms ?? []))
      .catch(() => setLoadError("Couldn't load rooms. Please refresh the page."))
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    setSavingName(true);
    const supabase = getBrowserClient();
    const { error } = await supabase.auth.updateUser({
      data: { full_name: nameDraft.trim() },
    });
    setSavingName(false);
    if (!error) setName(nameDraft.trim());
  }

  return (
    <>
      <SiteHeader user={{ name: name || email, email }} />
      <main className="flex-grow w-full px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto py-8 md:py-12">
        {!name && (
          <div className="card mb-8 max-w-lg">
            <h2 className="font-headline-md text-headline-md text-on-surface mb-2">
              What&apos;s your name?
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
              We&apos;ll show this on your bookings and confirmation email.
            </p>
            <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3">
              <input
                className="input-field"
                placeholder="Full name"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                autoFocus
              />
              <button type="submit" className="btn-primary whitespace-nowrap" disabled={savingName || !nameDraft.trim()}>
                {savingName ? "Saving…" : "Save"}
              </button>
            </form>
          </div>
        )}

        <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary mb-2">
              Available Rooms
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Select a study space for your upcoming session.
            </p>
          </div>
        </div>

        {loadError && <ErrorBanner message={loadError} />}

        {!loadError && loading && (
          <p className="font-body-md text-body-md text-on-surface-variant">Loading rooms…</p>
        )}

        {!loadError && !loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 border border-outline-variant flex flex-col overflow-hidden group"
              >
                <div className="h-32 relative overflow-hidden bg-gradient-to-br from-primary to-primary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-6xl text-on-primary/40" aria-hidden>
                    {ROOM_ICON[room.name] ?? "meeting_room"}
                  </span>
                </div>
                <div className="p-6 flex flex-col flex-grow">
                  <div className="flex justify-between items-start mb-4">
                    <h2 className="font-headline-md text-headline-md text-primary">{room.name}</h2>
                    <div className="flex items-center gap-1 bg-surface-container px-2 py-1 rounded text-on-surface-variant">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden>
                        group
                      </span>
                      <span className="font-label-md text-label-md">{room.capacity}</span>
                    </div>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mb-6 flex-grow">
                    {room.description}
                  </p>
                  <button
                    className="w-full bg-primary text-on-primary py-3 rounded-lg font-label-md text-label-md hover:bg-primary-container transition-colors focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:outline-none flex justify-center items-center gap-2"
                    onClick={() => router.push(`/book/${room.id}`)}
                    disabled={!name}
                    title={!name ? "Add your name above first" : undefined}
                  >
                    Book Room
                    <span className="material-symbols-outlined text-[18px]" aria-hidden>
                      arrow_forward
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
