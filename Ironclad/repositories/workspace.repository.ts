import { prisma } from "@/lib/prisma";
import { MockDb, checkDbConnection } from "@/lib/mockDb";

export class WorkspaceRepository {
  static async create(name: string, description: string | undefined, ownerId: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.workspace.create({
          data: {
            name,
            description,
            ownerId,
            memberIds: [ownerId],
            workspaceIds: {
              // Note: Prisma MongoDB handles many-to-many through array fields
            }
          } as any // Use as any to prevent strict type errors during setup
        });
      } catch (error) {
        console.warn("MongoDB write failed, falling back to mock database.", error);
      }
    }

    // Mock DB Fallback
    let newWorkspace: any;
    MockDb.update((db) => {
      newWorkspace = {
        id: MockDb.generateId(),
        name,
        description: description || null,
        ownerId,
        memberIds: [ownerId],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.workspaces.push(newWorkspace);
      // Link to user workspaceIds
      const user = db.users.find((u) => u.id === ownerId);
      if (user) {
        if (!(user as any).workspaceIds) (user as any).workspaceIds = [];
        (user as any).workspaceIds.push(newWorkspace.id);
      }
    });
    return newWorkspace;
  }

  static async findById(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.workspace.findUnique({
          where: { id },
          include: {
            owner: true,
            members: true,
            boards: true,
          },
        });
      } catch (error) {
        console.warn("MongoDB read failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    const workspace = db.workspaces.find((w) => w.id === id);
    if (!workspace) return null;

    const owner = db.users.find((u) => u.id === workspace.ownerId) || null;
    const members = db.users.filter((u) => workspace.memberIds.includes(u.id));
    const boards = db.boards.filter((b) => b.workspaceId === id && !b.archived);

    return {
      ...workspace,
      owner,
      members,
      boards,
    };
  }

  static async findAllByUserId(userId: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.workspace.findMany({
          where: {
            memberIds: {
              has: userId,
            },
          },
          include: {
            boards: {
              where: { archived: false },
            },
          },
        });
      } catch (error) {
        console.warn("MongoDB query failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    const workspaces = db.workspaces.filter((w) => w.memberIds.includes(userId));
    return workspaces.map((w) => ({
      ...w,
      boards: db.boards.filter((b) => b.workspaceId === w.id && !b.archived),
    }));
  }

  static async update(id: string, data: { name?: string; description?: string }) {
    if (checkDbConnection()) {
      try {
        return await prisma.workspace.update({
          where: { id },
          data,
        });
      } catch (error) {
        console.warn("MongoDB update failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let updatedWorkspace: any;
    MockDb.update((db) => {
      const idx = db.workspaces.findIndex((w) => w.id === id);
      if (idx !== -1) {
        db.workspaces[idx] = {
          ...db.workspaces[idx],
          ...data,
          updatedAt: new Date().toISOString(),
        };
        updatedWorkspace = db.workspaces[idx];
      }
    });
    return updatedWorkspace;
  }

  static async delete(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.workspace.delete({
          where: { id },
        });
      } catch (error) {
        console.warn("MongoDB delete failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let deletedWorkspace: any;
    MockDb.update((db) => {
      const idx = db.workspaces.findIndex((w) => w.id === id);
      if (idx !== -1) {
        deletedWorkspace = db.workspaces[idx];
        db.workspaces.splice(idx, 1);
        // Clean up boards, lists, cards associated with workspace
        const boardsToDelete = db.boards.filter((b) => b.workspaceId === id);
        db.boards = db.boards.filter((b) => b.workspaceId !== id);
        const boardIds = boardsToDelete.map((b) => b.id);
        const listsToDelete = db.lists.filter((l) => boardIds.includes(l.boardId));
        db.lists = db.lists.filter((l) => !boardIds.includes(l.boardId));
        const listIds = listsToDelete.map((l) => l.id);
        db.cards = db.cards.filter((c) => !listIds.includes(c.listId));
      }
    });
    return deletedWorkspace;
  }

  static async addMember(id: string, memberEmail: string) {
    if (checkDbConnection()) {
      try {
        const user = await prisma.user.findUnique({ where: { email: memberEmail } });
        if (!user) throw new Error("UserNotFound");

        return await prisma.workspace.update({
          where: { id },
          data: {
            memberIds: {
              push: user.id,
            },
          },
        });
      } catch (error) {
        if ((error as any).message === "UserNotFound") throw error;
        console.warn("MongoDB update failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let updatedWorkspace: any;
    let userNotFound = true;

    MockDb.update((db) => {
      const user = db.users.find((u) => u.email === memberEmail);
      if (user) {
        userNotFound = false;
        const wIdx = db.workspaces.findIndex((w) => w.id === id);
        if (wIdx !== -1) {
          const workspace = db.workspaces[wIdx];
          if (!workspace.memberIds.includes(user.id)) {
            workspace.memberIds.push(user.id);
          }
          workspace.updatedAt = new Date().toISOString();
          updatedWorkspace = workspace;
        }
      }
    });

    if (userNotFound) {
      throw new Error("UserNotFound");
    }
    return updatedWorkspace;
  }

  static async removeMember(id: string, memberId: string) {
    if (checkDbConnection()) {
      try {
        const workspace = await prisma.workspace.findUnique({ where: { id } });
        if (!workspace) throw new Error("WorkspaceNotFound");

        return await prisma.workspace.update({
          where: { id },
          data: {
            memberIds: {
              set: workspace.memberIds.filter((mid: string) => mid !== memberId),
            },
          },
        });
      } catch (error) {
        console.warn("MongoDB update failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let updatedWorkspace: any;
    MockDb.update((db) => {
      const wIdx = db.workspaces.findIndex((w) => w.id === id);
      if (wIdx !== -1) {
        const workspace = db.workspaces[wIdx];
        workspace.memberIds = workspace.memberIds.filter((mid) => mid !== memberId);
        workspace.updatedAt = new Date().toISOString();
        updatedWorkspace = workspace;
      }
    });
    return updatedWorkspace;
  }
}
