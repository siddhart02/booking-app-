import { redirect } from "next/navigation";
import { getServerClient } from "@/lib/supabase/server";
import { DetailsClient } from "@/components/DetailsClient";

export default async function DetailsPage() {
  const supabase = getServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    "";

  return (
    <DetailsClient
      email={user.email ?? ""}
      initialName={fullName}
    />
  );
}
