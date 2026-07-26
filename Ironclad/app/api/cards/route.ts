import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { CardService } from "@/services/card.service";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { listId, title, position, boardId } = await request.json();
    const card = await CardService.createCard(listId, title, position, user.id, boardId);
    return NextResponse.json(card, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
