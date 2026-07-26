import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { BoardService } from "@/services/board.service";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { workspaceId, title, background, visibility } = await request.json();
    const board = await BoardService.createBoard(workspaceId, title, background, visibility);
    return NextResponse.json(board, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
