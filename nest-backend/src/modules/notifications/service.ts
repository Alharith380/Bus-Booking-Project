import { AppError } from '../../common/errors/app-error';
import { parseId } from '../../common/utils/ids';
import { serializeNotification } from '../../common/utils/serializers';
import { notificationsRepository } from './repository';

export const notificationsService = {
  async list(userId: string, unreadOnly: boolean) {
    const notifications = await notificationsRepository.findByUser(userId, unreadOnly);
    return notifications.map(serializeNotification);
  },

  async markRead(id: string, userId: string) {
    const notification = await notificationsRepository.markRead(
      parseId(id, 'الإشعار').toString(),
      userId,
    );
    if (!notification) throw AppError.notFound('الإشعار غير موجود');
    return serializeNotification(notification);
  },

  async markAllRead(userId: string) {
    const result = await notificationsRepository.markAllRead(userId);
    return { updated: result.modifiedCount };
  },
};
