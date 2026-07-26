import { NotificationRepository } from "@/repositories/notification.repository";

export class NotificationService {
  static async getUserNotifications(userId: string) {
    return await NotificationRepository.findAllByUserId(userId);
  }

  static async markAsRead(id: string) {
    return await NotificationRepository.markAsRead(id);
  }

  static async markAllAsRead(userId: string) {
    return await NotificationRepository.markAllAsRead(userId);
  }
}
