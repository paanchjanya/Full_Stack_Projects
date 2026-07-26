import { prisma } from "@/lib/prisma";
import { MockDb, checkDbConnection } from "@/lib/mockDb";

export class BoardRepository {
  static async create(workspaceId: string, title: string, background: string, visibility = "private") {
    if (checkDbConnection()) {
      try {
        return await prisma.board.create({
          data: {
            workspaceId,
            title,
            background,
            visibility,
            archived: false,
          },
        });
      } catch (error) {
        console.warn("MongoDB create failed, falling back to mock database.", error);
      }
    }

    // Mock DB Fallback
    let newBoard: any;
    MockDb.update((db) => {
      newBoard = {
        id: MockDb.generateId(),
        workspaceId,
        title,
        background,
        visibility,
        archived: false,
        createdAt: new Date().toISOString(),
      };
      db.boards.push(newBoard);
      // Let's create default lists for a new board: Todo, Doing, Done
      const defaultLists = ["Todo", "Doing", "Done"];
      defaultLists.forEach((listTitle, idx) => {
        db.lists.push({
          id: MockDb.generateId(),
          boardId: newBoard.id,
          title: listTitle,
          position: (idx + 1) * 1000,
        });
      });
    });
    return newBoard;
  }

  static async findById(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.board.findUnique({
          where: { id },
          include: {
            lists: {
              include: {
                cards: {
                  where: { archived: false },
                  orderBy: { position: "asc" },
                },
              },
              orderBy: { position: "asc" },
            },
          },
        });
      } catch (error) {
        console.warn("MongoDB read failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    const board = db.boards.find((b) => b.id === id);
    if (!board) return null;

    const lists = db.lists
      .filter((l) => l.boardId === id)
      .map((l) => {
        const cards = db.cards
          .filter((c) => c.listId === l.id && !c.archived)
          .sort((a, b) => a.position - b.position);
        return {
          ...l,
          cards,
        };
      })
      .sort((a, b) => a.position - b.position);

    return {
      ...board,
      lists,
    };
  }

  static async findAllByWorkspaceId(workspaceId: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.board.findMany({
          where: { workspaceId, archived: false },
          orderBy: { createdAt: "desc" },
        });
      } catch (error) {
        console.warn("MongoDB query failed, falling back to mock database.");
      }
    }

    const db = MockDb.get();
    return db.boards
      .filter((b) => b.workspaceId === workspaceId && !b.archived)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static async update(
    id: string,
    data: { title?: string; background?: string; visibility?: string; archived?: boolean }
  ) {
    if (checkDbConnection()) {
      try {
        return await prisma.board.update({
          where: { id },
          data,
        });
      } catch (error) {
        console.warn("MongoDB update failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let updatedBoard: any;
    MockDb.update((db) => {
      const idx = db.boards.findIndex((b) => b.id === id);
      if (idx !== -1) {
        db.boards[idx] = {
          ...db.boards[idx],
          ...data,
        };
        updatedBoard = db.boards[idx];
      }
    });
    return updatedBoard;
  }

  static async delete(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.board.delete({
          where: { id },
        });
      } catch (error) {
        console.warn("MongoDB delete failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let deletedBoard: any;
    MockDb.update((db) => {
      const idx = db.boards.findIndex((b) => b.id === id);
      if (idx !== -1) {
        deletedBoard = db.boards[idx];
        db.boards.splice(idx, 1);
        // Clean up lists and cards associated with the board
        const listsToDelete = db.lists.filter((l) => l.boardId === id);
        db.lists = db.lists.filter((l) => l.boardId !== id);
        const listIds = listsToDelete.map((l) => l.id);
        db.cards = db.cards.filter((c) => !listIds.includes(c.listId));
      }
    });
    return deletedBoard;
  }

  static async duplicate(id: string, newTitle: string) {
    if (checkDbConnection()) {
      try {
        const sourceBoard = await prisma.board.findUnique({
          where: { id },
          include: {
            lists: {
              include: {
                cards: {
                  where: { archived: false },
                  orderBy: { position: "asc" },
                },
              },
            },
          },
        });
        if (!sourceBoard) throw new Error("BoardNotFound");

        const newBoard = await prisma.board.create({
          data: {
            workspaceId: sourceBoard.workspaceId,
            title: newTitle,
            background: sourceBoard.background,
            visibility: sourceBoard.visibility,
            archived: false,
          },
        });

        // Duplicate lists and cards
        for (const list of sourceBoard.lists) {
          const newList = await prisma.list.create({
            data: {
              boardId: newBoard.id,
              title: list.title,
              position: list.position,
            },
          });

          for (const card of list.cards) {
            await prisma.card.create({
              data: {
                listId: newList.id,
                title: card.title,
                description: card.description,
                position: card.position,
                labels: card.labels,
                memberIds: card.memberIds,
                dueDate: card.dueDate,
                createdBy: card.createdBy,
                archived: false,
              },
            });
          }
        }

        return newBoard;
      } catch (error) {
        if ((error as any).message === "BoardNotFound") throw error;
        console.warn("MongoDB duplicate failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let duplicatedBoard: any;
    MockDb.update((db) => {
      const source = db.boards.find((b) => b.id === id);
      if (!source) return;

      duplicatedBoard = {
        id: MockDb.generateId(),
        workspaceId: source.workspaceId,
        title: newTitle,
        background: source.background,
        visibility: source.visibility,
        archived: false,
        createdAt: new Date().toISOString(),
      };
      db.boards.push(duplicatedBoard);

      const sourceLists = db.lists.filter((l) => l.boardId === id);
      sourceLists.forEach((l) => {
        const newList = {
          id: MockDb.generateId(),
          boardId: duplicatedBoard.id,
          title: l.title,
          position: l.position,
        };
        db.lists.push(newList);

        const sourceCards = db.cards.filter((c) => c.listId === l.id && !c.archived);
        sourceCards.forEach((c) => {
          db.cards.push({
            ...c,
            id: MockDb.generateId(),
            listId: newList.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        });
      });
    });
    return duplicatedBoard;
  }
}
