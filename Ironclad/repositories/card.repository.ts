import { prisma } from "@/lib/prisma";
import { MockDb, checkDbConnection } from "@/lib/mockDb";

export class CardRepository {
  static async create(listId: string, title: string, position: number, createdBy: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.card.create({
          data: {
            listId,
            title,
            position,
            createdBy,
            labels: [],
            memberIds: [],
            archived: false,
          },
        });
      } catch (error) {
        console.warn("MongoDB create failed, falling back to mock database.", error);
      }
    }

    // Mock DB Fallback
    let newCard: any;
    MockDb.update((db) => {
      newCard = {
        id: MockDb.generateId(),
        listId,
        title,
        description: "",
        position,
        labels: [],
        memberIds: [],
        dueDate: null,
        archived: false,
        createdBy,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.cards.push(newCard);
    });
    return newCard;
  }

  static async findById(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.card.findUnique({
          where: { id },
          include: {
            checklist: { orderBy: { position: "asc" } },
            comments: { orderBy: { createdAt: "desc" } },
            attachments: { orderBy: { createdAt: "desc" } },
            activities: { orderBy: { createdAt: "desc" } },
          },
        });
      } catch (error) {
        console.warn("MongoDB read failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    const card = db.cards.find((c) => c.id === id);
    if (!card) return null;

    const checklist = db.checklistItems
      .filter((ci) => ci.cardId === id)
      .sort((a, b) => a.position - b.position);
    const comments = db.comments
      .filter((c) => c.cardId === id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const attachments = db.attachments
      .filter((a) => a.cardId === id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const activities = db.activities
      .filter((a) => a.cardId === id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      ...card,
      checklist,
      comments,
      attachments,
      activities,
    };
  }

  static async update(
    id: string,
    data: {
      title?: string;
      description?: string | null;
      labels?: string[];
      memberIds?: string[];
      dueDate?: Date | string | null;
      archived?: boolean;
      listId?: string;
      position?: number;
    }
  ) {
    if (checkDbConnection()) {
      try {
        // Parse dates correctly
        const parsedData = { ...data };
        if (parsedData.dueDate) {
          parsedData.dueDate = new Date(parsedData.dueDate);
        }
        return await prisma.card.update({
          where: { id },
          data: parsedData as any,
        });
      } catch (error) {
        console.warn("MongoDB update failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let updatedCard: any;
    MockDb.update((db) => {
      const idx = db.cards.findIndex((c) => c.id === id);
      if (idx !== -1) {
        db.cards[idx] = {
          ...db.cards[idx],
          ...data,
          dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : data.dueDate === null ? null : db.cards[idx].dueDate,
          updatedAt: new Date().toISOString(),
        };
        updatedCard = db.cards[idx];
      }
    });
    return updatedCard;
  }

  static async delete(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.card.delete({
          where: { id },
        });
      } catch (error) {
        console.warn("MongoDB delete failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let deletedCard: any;
    MockDb.update((db) => {
      const idx = db.cards.findIndex((c) => c.id === id);
      if (idx !== -1) {
        deletedCard = db.cards[idx];
        db.cards.splice(idx, 1);
        // Clean up sub-collections
        db.checklistItems = db.checklistItems.filter((ci) => ci.cardId !== id);
        db.comments = db.comments.filter((c) => c.cardId !== id);
        db.attachments = db.attachments.filter((a) => a.cardId !== id);
        db.activities = db.activities.filter((a) => a.cardId !== id);
      }
    });
    return deletedCard;
  }

  static async reorder(cards: { id: string; position: number; listId?: string }[]) {
    if (checkDbConnection()) {
      try {
        await prisma.$transaction(
          cards.map((c) =>
            prisma.card.update({
              where: { id: c.id },
              data: {
                position: c.position,
                ...(c.listId ? { listId: c.listId } : {}),
              },
            })
          )
        );
        return;
      } catch (error) {
        console.warn("MongoDB transaction reorder failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    MockDb.update((db) => {
      cards.forEach((c) => {
        const idx = db.cards.findIndex((item) => item.id === c.id);
        if (idx !== -1) {
          db.cards[idx].position = c.position;
          if (c.listId) {
            db.cards[idx].listId = c.listId;
          }
          db.cards[idx].updatedAt = new Date().toISOString();
        }
      });
    });
  }

  static async search(query: string, workspaceId: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.card.findMany({
          where: {
            list: {
              board: {
                workspaceId,
              },
            },
            archived: false,
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
              { labels: { hasSome: [query] } },
            ],
          },
          include: {
            list: {
              select: {
                title: true,
                board: {
                  select: { title: true },
                },
              },
            },
          },
        });
      } catch (error) {
        console.warn("MongoDB search failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    const workspaceBoards = db.boards.filter((b) => b.workspaceId === workspaceId);
    const boardIds = workspaceBoards.map((b) => b.id);
    const workspaceLists = db.lists.filter((l) => boardIds.includes(l.boardId));
    const listIds = workspaceLists.map((l) => l.id);

    const q = query.toLowerCase();
    const matchedCards = db.cards.filter((c) => {
      if (c.archived || !listIds.includes(c.listId)) return false;
      const titleMatch = c.title.toLowerCase().includes(q);
      const descMatch = c.description?.toLowerCase().includes(q) || false;
      const labelMatch = c.labels.some((l) => l.toLowerCase().includes(q));
      return titleMatch || descMatch || labelMatch;
    });

    return matchedCards.map((c) => {
      const list = workspaceLists.find((l) => l.id === c.listId);
      const board = list ? workspaceBoards.find((b) => b.id === list.boardId) : null;
      return {
        ...c,
        list: {
          title: list?.title || "",
          board: {
            title: board?.title || "",
          },
        },
      };
    });
  }

  // Checklist management
  static async addChecklistItem(cardId: string, title: string, position: number) {
    if (checkDbConnection()) {
      try {
        return await prisma.checklistItem.create({
          data: {
            cardId,
            title,
            completed: false,
            position,
          },
        });
      } catch (error) {
        console.warn("MongoDB create failed, falling back to mock database.");
      }
    }

    let newItem: any;
    MockDb.update((db) => {
      newItem = {
        id: MockDb.generateId(),
        cardId,
        title,
        completed: false,
        position,
      };
      db.checklistItems.push(newItem);
    });
    return newItem;
  }

  static async updateChecklistItem(id: string, completed: boolean) {
    if (checkDbConnection()) {
      try {
        return await prisma.checklistItem.update({
          where: { id },
          data: { completed },
        });
      } catch (error) {
        console.warn("MongoDB update failed, falling back to mock database.");
      }
    }

    let updated: any;
    MockDb.update((db) => {
      const idx = db.checklistItems.findIndex((ci) => ci.id === id);
      if (idx !== -1) {
        db.checklistItems[idx].completed = completed;
        updated = db.checklistItems[idx];
      }
    });
    return updated;
  }

  static async deleteChecklistItem(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.checklistItem.delete({
          where: { id },
        });
      } catch (error) {
        console.warn("MongoDB delete failed, falling back to mock database.");
      }
    }

    let deleted: any;
    MockDb.update((db) => {
      const idx = db.checklistItems.findIndex((ci) => ci.id === id);
      if (idx !== -1) {
        deleted = db.checklistItems[idx];
        db.checklistItems.splice(idx, 1);
      }
    });
    return deleted;
  }

  // Attachment management
  static async addAttachment(cardId: string, filename: string, url: string, uploadedBy: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.attachment.create({
          data: {
            cardId,
            filename,
            url,
            uploadedBy,
          },
        });
      } catch (error) {
        console.warn("MongoDB create failed, falling back to mock database.");
      }
    }

    let newAttachment: any;
    MockDb.update((db) => {
      newAttachment = {
        id: MockDb.generateId(),
        cardId,
        filename,
        url,
        uploadedBy,
        createdAt: new Date().toISOString(),
      };
      db.attachments.push(newAttachment);
    });
    return newAttachment;
  }

  static async deleteAttachment(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.attachment.delete({
          where: { id },
        });
      } catch (error) {
        console.warn("MongoDB delete failed, falling back to mock database.");
      }
    }

    let deleted: any;
    MockDb.update((db) => {
      const idx = db.attachments.findIndex((a) => a.id === id);
      if (idx !== -1) {
        deleted = db.attachments[idx];
        db.attachments.splice(idx, 1);
      }
    });
    return deleted;
  }
}
