import { Notification } from '../../models/notification.model';

export const notificationsRepository = {
  findByUser(userId: string, unreadOnly: boolean) {
    const filter: Record<string, unknown> = { userId };
    if (unreadOnly) filter.isRead = false;
    return Notification.find(filter).sort({ createdAt: -1 });
  },

  markRead(id: string, userId: string) {
    return Notification.findOneAndUpdate(
      { _id: id, userId },
      { $set: { isRead: true } },
      { new: true },
    );
  },

  markAllRead(userId: string) {
    return Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
  },

  create(input: Record<string, unknown>) {
    return Notification.create(input);
  },

  createMany(inputs: Record<string, unknown>[]) {
    if (inputs.length === 0) return Promise.resolve([]);
    return Notification.insertMany(inputs);
  },
};
