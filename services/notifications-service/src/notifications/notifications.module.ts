import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { InternalServiceGuard } from '../common/guards/internal-service.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { NotificationsController } from './notifications.controller';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsService } from './notifications.service';
import { Notification, NotificationSchema } from './schemas/notification.schema';
import {
  SupportMessage,
  SupportMessageSchema,
} from './schemas/support-message.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
      { name: SupportMessage.name, schema: SupportMessageSchema },
    ]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'novacart_dev_jwt_secret_2026',
    }),
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationsGateway,
    JwtAuthGuard,
    InternalServiceGuard,
  ],
})
export class NotificationsModule {}
