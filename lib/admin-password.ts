// Node-only (bcryptjs). Import this only from API routes (Node runtime),
// never from middleware.ts (Edge runtime) — see admin-session.ts for the
// Edge-safe session cookie logic.

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!hash) {
    throw new Error("Missing required environment variable: ADMIN_PASSWORD_HASH");
  }
  const bcrypt = await import("bcryptjs");
  return bcrypt.compare(password, hash);
}
