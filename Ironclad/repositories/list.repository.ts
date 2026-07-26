import { prisma } from "@/lib/prisma";
import { MockDb, checkDbConnection } from "@/lib/mockDb";

export class ListRepository {
  static async create(boardId: string, title: string, position: number) {
    if (checkDbConnection()) {
      try {
        return await prisma.list.create({
          data: {
            boardId,
            title,
            position,
          },
        });
      } catch (error) {
        console.warn("MongoDB create failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let newList: any;
    MockDb.update((db) => {
      newList = {
        id: MockDb.generateId(),
        boardId,
        title,
        position,
      };
      db.lists.push(newList);
    });
    return newList;
  }

  static async update(id: string, data: { title?: string; position?: number }) {
    if (checkDbConnection()) {
      try {
        return await prisma.list.update({
          where: { id },
          data,
        });
      } catch (error) {
        console.warn("MongoDB update failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let updatedList: any;
    MockDb.update((db) => {
      const idx = db.lists.findIndex((l) => l.id === id);
      if (idx !== -1) {
        db.lists[idx] = {
          ...db.lists[idx],
          ...data,
        };
        updatedList = db.lists[idx];
      }
    });
    return updatedList;
  }

  static async delete(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.list.delete({
          where: { id },
        });
      } catch (error) {
        console.warn("MongoDB delete failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let deletedList: any;
    MockDb.update((db) => {
      const idx = db.lists.findIndex((l) => l.id === id);
      if (idx !== -1) {
        deletedList = db.lists[idx];
        db.lists.splice(idx, 1);
        // Clean up cards inside list
        db.cards = db.cards.filter((c) => c.listId !== id);
      }
    });
    return deletedList;
  }

  static async reorder(lists: { id: string; position: number }[]) {
    if (checkDbConnection()) {
      try {
        // Run in transaction to optimize multiple updates
        await prisma.$transaction(
          lists.map((l) =>
            prisma.list.update({
              where: { id: l.id },
              data: { position: l.position },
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
      lists.forEach((l) => {
        const idx = db.lists.findIndex((item) => item.id === l.id);
        if (idx !== -1) {
          db.lists[idx].position = l.position;
        }
      });
    });
  }
}
