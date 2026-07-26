import { prisma } from "@/lib/prisma";
import { MockDb, checkDbConnection } from "@/lib/mockDb";

export class NotificationRepository {
  static async create(userId: string, type: string, title: string, description: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.notification.create({
          data: {
            userId,
            type,
            title,
            description,
            read: false,
          },
        });
      } catch (error) {
        console.warn("MongoDB create failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let newNotif: any;
    MockDb.update((db) => {
      newNotif = {
        id: MockDb.generateId(),
        userId,
        type,
        title,
        description,
        read: false,
        createdAt: new Date().toISOString(),
      };
      db.notifications.push(newNotif);
    });
    return newNotif;
  }

  static async findAllByUserId(userId: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.notification.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
        });
      } catch (error) {
        console.warn("MongoDB query failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    const db = MockDb.get();
    return db.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static async markAsRead(id: string) {
    if (checkDbConnection()) {
      try {
        return await prisma.notification.update({
          where: { id },
          data: { read: true },
        });
      } catch (error) {
        console.warn("MongoDB update failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    let updated: any;
    MockDb.update((db) => {
      const idx = db.notifications.findIndex((n) => n.id === id);
      if (idx !== -1) {
        db.notifications[idx].read = true;
        updated = db.notifications[idx];
      }
    });
    return updated;
  }

  static async markAllAsRead(userId: string) {
    if (checkDbConnection()) {
      try {
        await prisma.notification.updateMany({
          where: { userId, read: false },
          data: { read: true },
        });
        return;
      } catch (error) {
        console.warn("MongoDB updateMany failed, falling back to mock database.");
      }
    }

    // Mock DB Fallback
    MockDb.update((db) => {
      db.notifications.forEach((n) => {
        if (n.userId === userId) {
          n.read = true;
        }
      });
    });
  }
}
