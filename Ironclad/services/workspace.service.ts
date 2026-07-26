import { z } from "zod";
import { WorkspaceRepository } from "@/repositories/workspace.repository";
import { sseRegistry } from "@/lib/sse";

// Zod schemas for validation
export const createWorkspaceSchema = z.object({
  name: z.string().min(2, "Workspace name must be at least 2 characters"),
  description: z.string().optional(),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().email("Invalid email format"),
});

export class WorkspaceService {
  static async createWorkspace(name: string, description: string | undefined, ownerId: string) {
    const validated = createWorkspaceSchema.parse({ name, description });
    const workspace = await WorkspaceRepository.create(validated.name, validated.description, ownerId);
    sseRegistry.broadcast("WORKSPACE_MUTATED", { action: "create", workspaceId: workspace.id });
    return workspace;
  }

  static async getWorkspace(id: string) {
    return await WorkspaceRepository.findById(id);
  }

  static async getUserWorkspaces(userId: string) {
    return await WorkspaceRepository.findAllByUserId(userId);
  }

  static async updateWorkspace(id: string, data: { name?: string; description?: string }) {
    const validated = updateWorkspaceSchema.parse(data);
    const workspace = await WorkspaceRepository.update(id, validated);
    sseRegistry.broadcast("WORKSPACE_MUTATED", { action: "update", workspaceId: id });
    return workspace;
  }

  static async deleteWorkspace(id: string) {
    const workspace = await WorkspaceRepository.delete(id);
    sseRegistry.broadcast("WORKSPACE_MUTATED", { action: "delete", workspaceId: id });
    return workspace;
  }

  static async inviteMember(id: string, email: string) {
    const validated = inviteMemberSchema.parse({ email });
    const workspace = await WorkspaceRepository.addMember(id, validated.email);
    sseRegistry.broadcast("WORKSPACE_MUTATED", { action: "member_added", workspaceId: id, email: validated.email });
    return workspace;
  }

  static async removeMember(id: string, memberId: string) {
    const workspace = await WorkspaceRepository.removeMember(id, memberId);
    sseRegistry.broadcast("WORKSPACE_MUTATED", { action: "member_removed", workspaceId: id, memberId });
    return workspace;
  }
}
