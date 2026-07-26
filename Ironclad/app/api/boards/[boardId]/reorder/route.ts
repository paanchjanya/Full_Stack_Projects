import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { BoardService } from "@/services/board.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ boardId: string }> }
) {
  try {
    const { boardId } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { lists } = await request.json();
    await BoardService.reorderLists(boardId, lists);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
