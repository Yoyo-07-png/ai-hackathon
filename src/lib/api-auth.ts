import { getSession } from "@/lib/session";

export async function getAuthenticatedUserId() {
  const session = await getSession();
  return session?.user.id ?? null;
}
