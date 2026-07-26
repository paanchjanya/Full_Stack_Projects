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

    const { content, boardId } = await request.json();
    if (!boardId || !content) {
      return NextResponse.json({ error: "Board ID and content are required" }, { status: 400 });
    }

    const comment = await CardService.addComment(cardId, user.id, content, boardId);
    return NextResponse.json(comment, { status: 201 });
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

    const { commentId, boardId } = await request.json();
    if (!boardId || !commentId) {
      return NextResponse.json({ error: "Board ID and Comment ID are required" }, { status: 400 });
    }

    await CardService.deleteComment(cardId, commentId, boardId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
