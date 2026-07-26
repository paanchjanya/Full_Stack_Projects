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

    const { filename, url, boardId } = await request.json();
    if (!boardId || !filename || !url) {
      return NextResponse.json({ error: "Board ID, filename, and URL are required" }, { status: 400 });
    }

    const attachment = await CardService.addAttachment(cardId, filename, url, user.id, boardId);
    return NextResponse.json(attachment, { status: 201 });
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

    const { attachmentId, boardId } = await request.json();
    if (!boardId || !attachmentId) {
      return NextResponse.json({ error: "Board ID and Attachment ID are required" }, { status: 400 });
    }

    await CardService.deleteAttachment(cardId, attachmentId, boardId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
