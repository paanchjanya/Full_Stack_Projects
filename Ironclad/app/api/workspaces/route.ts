import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { WorkspaceService } from "@/services/workspace.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const workspaces = await WorkspaceService.getUserWorkspaces(user.id);
    return NextResponse.json(workspaces);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { name, description } = await request.json();
    const workspace = await WorkspaceService.createWorkspace(name, description, user.id);
    return NextResponse.json(workspace, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
