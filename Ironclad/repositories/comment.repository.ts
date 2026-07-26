import { prisma } from "@/lib/prisma";
import { MockDb, checkDbConnection } from "@/lib/mockDb";

export class CommentRepository {
  static async create(cardId: string, userId: string, content: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.comment.create({
          data: {
            cardId,
            userId,
            content,
          },
        });
      } catch (error) {
        console.warn("MongoDB create failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let newComment: any;
    MockDb.update((db) => {
      newComment = {
        id: MockDb.generateId(),
        cardId,
        userId,
        content,
        createdAt: new Date().toISOString(),
      };
      db.comments.push(newComment);
    });
    return newComment;
  }

  static async delete(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.comment.delete({
          where: { id },
        });
      } catch (error) {
        console.warn("MongoDB delete failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let deletedComment: any;
    MockDb.update((db) => {
      const idx = db.comments.findIndex((c) => c.id === id);
      if (idx !== -1) {
        deletedComment = db.comments[idx];
        db.comments.splice(idx, 1);
      }
    });
    return deletedComment;
  }

  static async findAllByCardId(cardId: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.comment.findMany({
          where: { cardId },
          orderBy: { createdAt: "desc" },
        });
      } catch (error) {
        console.warn("MongoDB query failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    return db.comments
      .filter((c) => c.cardId === cardId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}
