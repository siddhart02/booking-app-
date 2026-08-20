import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.error("[api/admin/rooms] ", error);
    return NextResponse.json({ error: "Failed to load rooms" }, { status: 500 });
  }
  return NextResponse.json({ rooms: data });
}
