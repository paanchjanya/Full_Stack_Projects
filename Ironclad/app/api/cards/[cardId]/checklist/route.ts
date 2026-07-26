import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { CardService } from "@/services/card.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ cardId: string }> }
) {
  try {
    const { cardId } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, position, boardId } = await request.json();
    if (!boardId || !title) {
      return NextResponse.json({ error: "Board ID and title are required" }, { status: 400 });
    }

    const item = await CardService.addChecklistItem(cardId, title, position, boardId);
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ cardId: string }> }
) {
  try {
    const { cardId } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { itemId, completed, boardId } = await request.json();
    if (!boardId || !itemId) {
      return NextResponse.json({ error: "Board ID and Item ID are required" }, { status: 400 });
    }

    const item = await CardService.updateChecklistItem(cardId, itemId, completed, user.id, boardId);
    return NextResponse.json(item);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ cardId: string }> }
) {
  try {
    const { cardId } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { itemId, boardId } = await request.json();
    if (!boardId || !itemId) {
      return NextResponse.json({ error: "Board ID and Item ID are required" }, { status: 400 });
    }

    await CardService.deleteChecklistItem(cardId, itemId, boardId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
