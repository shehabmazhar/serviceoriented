import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateNotificationEventDto } from './dto/create-notification-event.dto';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { CreateSupportMessageDto } from './dto/support-message.dto';
import { NotificationsGateway } from './notifications.gateway';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import {
  SupportMessage,
  SupportMessageDocument,
} from './schemas/support-message.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
    @InjectModel(SupportMessage.name)
    private readonly supportMessageModel: Model<SupportMessageDocument>,
    private readonly gateway: NotificationsGateway,
  ) {}

  async createFromEvent(dto: CreateNotificationEventDto) {
    const saved = await this.notificationModel.create({
      ...dto,
      read: false,
    });
    const plain = saved.toObject();
    this.gateway.emitOrderEvent(plain);
    return plain;
  }

  async findForUser(userId: string, query: QueryNotificationsDto) {
    const filter: Record<string, unknown> = { userId };
    if (query.unreadOnly) {
      filter.read = false;
    }
    return this.notificationModel.find(filter).sort({ createdAt: -1 }).limit(50).lean();
  }

  async getUnreadCount(userId: string) {
    const unreadCount = await this.notificationModel.countDocuments({
      userId,
      read: false,
    });
    return { unreadCount };
  }

  async markAsRead(userId: string, id: string) {
    const updated = await this.notificationModel
      .findOneAndUpdate({ _id: id, userId }, { read: true }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException(`Notification ${id} not found`);
    }
    return updated;
  }

  async markAllRead(userId: string) {
    const res = await this.notificationModel.updateMany(
      { userId, read: false },
      { read: true },
    );
    return { modifiedCount: res.modifiedCount };
  }

  async deleteOne(userId: string, id: string) {
    const deleted = await this.notificationModel
      .findOneAndDelete({ _id: id, userId })
      .lean();
    if (!deleted) {
      throw new NotFoundException(`Notification ${id} not found`);
    }
    return { deleted: true, id };
  }

  async postSupportMessage(
    user: { sub: string; email: string; role: string; fullName?: string },
    dto: CreateSupportMessageDto,
  ) {
    const isAgent = user.role === 'customer_service' || user.role === 'admin';
    const targetThread = isAgent && dto.threadId ? dto.threadId : user.sub;
    if (!isAgent && dto.threadId && dto.threadId !== user.sub) {
      throw new ForbiddenException('Customers may only message their own support thread');
    }

    const saved = await this.supportMessageModel.create({
      threadId: targetThread,
      senderId: user.sub,
      senderName: user.fullName || user.email.split('@')[0],
      senderEmail: user.email,
      senderRole: user.role,
      message: dto.message.trim(),
    });
    const plain = saved.toObject();
    this.gateway.emitSupportMessage(plain);
    return plain;
  }

  async getSupportMessages(
    user: { sub: string; role: string },
    threadId?: string,
  ) {
    const isAgent = user.role === 'customer_service' || user.role === 'admin';
    const filter = isAgent
      ? threadId
        ? { threadId }
        : {}
      : { threadId: user.sub };

    return this.supportMessageModel
      .find(filter)
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();
  }
}
