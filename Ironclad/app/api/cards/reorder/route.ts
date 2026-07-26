import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { CardService } from "@/services/card.service";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { boardId, cards } = await request.json();
    if (!boardId || !cards) {
      return NextResponse.json({ error: "Board ID and cards array are required" }, { status: 400 });
    }

    await CardService.reorderCards(boardId, cards);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
