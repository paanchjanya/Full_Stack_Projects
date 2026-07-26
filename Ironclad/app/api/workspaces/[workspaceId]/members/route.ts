import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { WorkspaceService } from "@/services/workspace.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const { workspaceId } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { email } = await request.json();
    const workspace = await WorkspaceService.inviteMember(workspaceId, email);
    return NextResponse.json(workspace);
  } catch (error) {
    const msg = (error as Error).message;
    if (msg === "UserNotFound") {
      return NextResponse.json({ error: "User with this email not found." }, { status: 404 });
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const { workspaceId } = await params;
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { memberId } = await request.json();
    const workspace = await WorkspaceService.removeMember(workspaceId, memberId);
    return NextResponse.json(workspace);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
