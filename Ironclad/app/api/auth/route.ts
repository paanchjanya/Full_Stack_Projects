import { NextResponse } from "next/server";
import { MockDb } from "@/lib/mockDb";
import { cookies } from "next/headers";

export async function GET() {
  const db = MockDb.get();
  return NextResponse.json({
    users: db.users,
  });
}

export async function POST(request: Request) {
  try {
    const { userId } = await request.json();
    const db = MockDb.get();
    const user = db.users.find((u) => u.id === userId);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const cookieStore = await cookies();
    cookieStore.set("userId", userId, {
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 1 week
    });

    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete("userId");
  return NextResponse.json({ success: true });
}
