import { z } from "zod";
import { CardRepository } from "@/repositories/card.repository";
import { CommentRepository } from "@/repositories/comment.repository";
import { ActivityRepository } from "@/repositories/activity.repository";
import { NotificationRepository } from "@/repositories/notification.repository";
import { sseRegistry } from "@/lib/sse";

export const createCardSchema = z.object({
  listId: z.string().min(1, "List ID is required"),
  title: z.string().min(1, "Card title cannot be empty"),
  position: z.number(),
  createdBy: z.string().min(1, "Creator ID is required"),
  boardId: z.string().min(1, "Board ID is required"),
});

export const updateCardSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  labels: z.array(z.string()).optional(),
  memberIds: z.array(z.string()).optional(),
  dueDate: z.string().nullable().optional(),
  archived: z.boolean().optional(),
  listId: z.string().optional(),
});

export const reorderCardsSchema = z.array(
  z.object({
    id: z.string(),
    position: z.number(),
    listId: z.string().optional(),
  })
);

export class CardService {
  static async createCard(listId: string, title: string, position: number, createdBy: string, boardId: string) {
    const validated = createCardSchema.parse({ listId, title, position, createdBy, boardId });
    const card = await CardRepository.create(validated.listId, validated.title, validated.position, validated.createdBy);

    // Audit Trail
    await ActivityRepository.create(card.id, createdBy, "created", JSON.stringify({ title }));

    sseRegistry.broadcast("BOARD_MUTATED", { action: "create_card", boardId, listId, cardId: card.id });
    return card;
  }

  static async getCardDetails(id: string) {
    return await CardRepository.findById(id);
  }

  static async updateCard(id: string, data: any, userId: string, boardId: string) {
    const validated = updateCardSchema.parse(data);
    const existing = await CardRepository.findById(id);
    if (!existing) throw new Error("CardNotFound");

    const updated = await CardRepository.update(id, validated);

    // Audit changes and notify assigned users
    const changes: string[] = [];
    if (validated.title && validated.title !== existing.title) {
      changes.push("title");
    }
    if (validated.description !== undefined && validated.description !== existing.description) {
      changes.push("description");
    }
    if (validated.dueDate !== undefined && validated.dueDate !== existing.dueDate) {
      changes.push("due_date");
      await ActivityRepository.create(id, userId, "due_changed", JSON.stringify({ dueDate: validated.dueDate }));
    }

    // Check newly assigned members
    if (validated.memberIds) {
      const existingMembers = existing.memberIds || [];
      const newMembers = validated.memberIds.filter((mId: string) => !existingMembers.includes(mId));

      for (const mId of newMembers) {
        if (mId !== userId) {
          await NotificationRepository.create(
            mId,
            "assignment",
            "Assigned to task",
            `You have been assigned to card: "${updated.title}"`
          );
          await ActivityRepository.create(id, userId, "assigned", JSON.stringify({ userId: mId }));
        }
      }
    }

    if (changes.length > 0) {
      await ActivityRepository.create(id, userId, "updated", JSON.stringify({ fields: changes }));
    }

    sseRegistry.broadcast("BOARD_MUTATED", { action: "update_card", boardId, cardId: id });
    return updated;
  }

  static async deleteCard(id: string, boardId: string) {
    const card = await CardRepository.delete(id);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "delete_card", boardId, cardId: id });
    return card;
  }

  static async reorderCards(boardId: string, cards: { id: string; position: number; listId?: string }[]) {
    const validated = reorderCardsSchema.parse(cards);
    await CardRepository.reorder(validated);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "reorder_cards", boardId });
  }

  // Comment logic
  static async addComment(cardId: string, userId: string, content: string, boardId: string) {
    const comment = await CommentRepository.create(cardId, userId, content);
    const card = await CardRepository.findById(cardId);

    if (card) {
      // Notify other assigned members
      const notifyUsers = (card.memberIds || []).filter((mId: string) => mId !== userId);
      for (const mId of notifyUsers) {
        await NotificationRepository.create(
          mId,
          "comment",
          "New Comment",
          `A new comment was added to "${card.title}": "${content.substring(0, 30)}..."`
        );
      }
      await ActivityRepository.create(cardId, userId, "comment", JSON.stringify({ commentId: comment.id }));
    }

    sseRegistry.broadcast("BOARD_MUTATED", { action: "add_comment", boardId, cardId });
    return comment;
  }

  static async deleteComment(cardId: string, commentId: string, boardId: string) {
    await CommentRepository.delete(commentId);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "delete_comment", boardId, cardId });
  }

  // Checklist Items
  static async addChecklistItem(cardId: string, title: string, position: number, boardId: string) {
    const item = await CardRepository.addChecklistItem(cardId, title, position);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "checklist_add", boardId, cardId });
    return item;
  }

  static async updateChecklistItem(cardId: string, itemId: string, completed: boolean, userId: string, boardId: string) {
    const item = await CardRepository.updateChecklistItem(itemId, completed);
    if (completed) {
      await ActivityRepository.create(
        cardId,
        userId,
        "checklist_completed",
        JSON.stringify({ itemTitle: item.title })
      );
    }
    sseRegistry.broadcast("BOARD_MUTATED", { action: "checklist_update", boardId, cardId });
    return item;
  }

  static async deleteChecklistItem(cardId: string, itemId: string, boardId: string) {
    const item = await CardRepository.deleteChecklistItem(itemId);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "checklist_delete", boardId, cardId });
    return item;
  }

  // Attachments
  static async addAttachment(cardId: string, filename: string, url: string, uploadedBy: string, boardId: string) {
    const attachment = await CardRepository.addAttachment(cardId, filename, url, uploadedBy);
    await ActivityRepository.create(cardId, uploadedBy, "attachment", JSON.stringify({ filename }));
    sseRegistry.broadcast("BOARD_MUTATED", { action: "attachment_add", boardId, cardId });
    return attachment;
  }

  static async deleteAttachment(cardId: string, attachmentId: string, boardId: string) {
    const attachment = await CardRepository.deleteAttachment(attachmentId);
    sseRegistry.broadcast("BOARD_MUTATED", { action: "attachment_delete", boardId, cardId });
    return attachment;
  }
}
