import { z } from "zod";
import { BoardRepository } from "@/repositories/board.repository";
import { ListRepository } from "@/repositories/list.repository";
import { sseRegistry } from "@/lib/sse";

export const createBoardSchema = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
  title: z.string().min(2, "Board title must be at least 2 characters"),
  background: z.string().min(1, "Background theme is required"),
  visibility: z.enum(["public", "private"]).default("private"),
});

export const updateBoardSchema = z.object({
  title: z.string().min(2).optional(),
  background: z.string().optional(),
  visibility: z.enum(["public", "private"]).optional(),
  archived: z.boolean().optional(),
});

export const reorderListsSchema = z.array(
  z.object({
    id: z.string(),
    position: z.number(),
  })
);

export class BoardService {
  static async createBoard(workspaceId: string, title: string, background: string, visibility?: "public" | "private") {
    const validated = createBoardSchema.parse({ workspaceId, title, background, visibility });
    const board = await BoardRepository.create(
      validated.workspaceId,
      validated.title,
      validated.background,
      validated.visibility
    );
    sseRegistry.broadcast("BOARD_MUTATED", { action: "create", boardId: board.id, workspaceId });
    return board;
  }

  static async getBoard(id: string) {
    return await BoardRepository.findById(id);
  }

  static async getWorkspaceBoards(workspaceId: string) {
    return await BoardRepository.findAllByWorkspaceId(workspaceId);
  }

  static async updateBoard(id: string, data: { title?: string; background?: string; visibility?: "public" | "private"; archived?: boolean }) {
    const validated = updateBoardSchema.parse(data);
    const board = await BoardRepository.update(id, validated as any);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "update", boardId: id });
    return board;
  }

  static async deleteBoard(id: string) {
    const board = await BoardRepository.delete(id);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "delete", boardId: id });
    return board;
  }

  static async duplicateBoard(id: string, newTitle: string) {
    const board = await BoardRepository.duplicate(id, newTitle);
    if (board) {
      sseRegistry.broadcast("BOARD_MUTATED", { action: "duplicate", boardId: board.id, workspaceId: board.workspaceId });
    }
    return board;
  }

  static async reorderLists(boardId: string, lists: { id: string; position: number }[]) {
    const validated = reorderListsSchema.parse(lists);
    await ListRepository.reorder(validated);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "reorder_lists", boardId });
  }

  static async createList(boardId: string, title: string, position: number) {
    const list = await ListRepository.create(boardId, title, position);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "create_list", boardId });
    return list;
  }

  static async updateList(boardId: string, listId: string, data: { title?: string; position?: number }) {
    const list = await ListRepository.update(listId, data);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "update_list", boardId });
    return list;
  }

  static async deleteList(boardId: string, listId: string) {
    const list = await ListRepository.delete(listId);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "delete_list", boardId });
    return list;
  }
}
