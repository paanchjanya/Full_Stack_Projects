import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { BoardService } from "@/services/board.service";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { boardId, title, position } = await request.json();
    const list = await BoardService.createList(boardId, title, position);
    return NextResponse.json(list, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
