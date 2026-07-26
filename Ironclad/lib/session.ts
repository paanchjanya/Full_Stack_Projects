import { cookies } from "next/headers";
import { MockDb } from "./mockDb";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("userId")?.value;

  const db = MockDb.get();
  // If a user cookie is set, try to match it
  if (userId) {
    const user = db.users.find((u) => u.id === userId);
    if (user) return user;
  }

  // Fallback to first user (Tony Stark) for easy local development
  return db.users[0];
}
