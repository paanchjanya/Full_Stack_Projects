import { prisma } from "@/lib/prisma";
import { MockDb, checkDbConnection } from "@/lib/mockDb";

export class ActivityRepository {
  static async create(cardId: string, userId: string, action: string, metadata: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.activity.create({
          data: {
            cardId,
            userId,
            action,
            metadata,
          },
        });
      } catch (error) {
        console.warn("MongoDB create failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let newActivity: any;
    MockDb.update((db) => {
      newActivity = {
        id: MockDb.generateId(),
        cardId,
        userId,
        action,
        metadata,
        createdAt: new Date().toISOString(),
      };
      db.activities.push(newActivity);
    });
    return newActivity;
  }

  static async findAllByCardId(cardId: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.activity.findMany({
          where: { cardId },
          orderBy: { createdAt: "desc" },
        });
      } catch (error) {
        console.warn("MongoDB query failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    return db.activities
      .filter((a) => a.cardId === cardId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static async findAllByBoardId(boardId: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.activity.findMany({
          where: {
            card: {
              list: {
                boardId,
              },
            },
          },
          include: {
            card: {
              select: { title: true },
            },
          },
          orderBy: { createdAt: "desc" },
        });
      } catch (error) {
        console.warn("MongoDB query failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    const lists = db.lists.filter((l) => l.boardId === boardId);
    const listIds = lists.map((l) => l.id);
    const cards = db.cards.filter((c) => listIds.includes(c.listId));
    const cardIds = cards.map((c) => c.id);

    const activities = db.activities.filter((a) => cardIds.includes(a.cardId));
    return activities
      .map((a) => {
        const card = cards.find((c) => c.id === a.cardId);
        return {
          ...a,
          card: {
            title: card?.title || "Unknown Card",
          },
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}
