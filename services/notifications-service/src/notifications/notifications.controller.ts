import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InternalServiceGuard } from '../common/guards/internal-service.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { TransformLoggingInterceptor } from '../common/interceptors/transform-logging.interceptor';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { CreateNotificationEventDto } from './dto/create-notification-event.dto';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { CreateSupportMessageDto } from './dto/support-message.dto';
import { NotificationsService } from './notifications.service';

interface RequestWithUser {
  user: { sub: string; email: string; role: string; fullName?: string };
}

@ApiTags('Notifications & Support Chat')
@Controller('notifications')
@UseInterceptors(TransformLoggingInterceptor)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('events')
  @ApiOperation({ summary: 'Internal event webhook called by Orders Service to persist & emit WebSocket updates' })
  @UseGuards(InternalServiceGuard)
  handleInternalEvent(@Body() dto: CreateNotificationEventDto) {
    return this.notificationsService.createFromEvent(dto);
  }

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List order notifications for the logged-in user' })
  @UseGuards(JwtAuthGuard)
  findAll(@Req() req: RequestWithUser, @Query() query: QueryNotificationsDto) {
    return this.notificationsService.findForUser(req.user.sub, query);
  }

  @Get('unread-count')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get unread notification count' })
  @UseGuards(JwtAuthGuard)
  unreadCount(@Req() req: RequestWithUser) {
    return this.notificationsService.getUnreadCount(req.user.sub);
  }

  @Get('support/messages')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get real-time support chat history for customer thread or all threads for agents' })
  @UseGuards(JwtAuthGuard)
  getSupportMessages(
    @Req() req: RequestWithUser,
    @Query('threadId') threadId?: string,
  ) {
    return this.notificationsService.getSupportMessages(req.user, threadId);
  }

  @Post('support/messages')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send support chat message and broadcast immediately over Socket.IO' })
  @UseGuards(JwtAuthGuard)
  postSupportMessage(
    @Req() req: RequestWithUser,
    @Body() dto: CreateSupportMessageDto,
  ) {
    return this.notificationsService.postSupportMessage(req.user, dto);
  }

  @Patch('read-all')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark all unread notifications as read' })
  @UseGuards(JwtAuthGuard)
  markAllRead(@Req() req: RequestWithUser) {
    return this.notificationsService.markAllRead(req.user.sub);
  }

  @Patch(':id/read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark single notification as read' })
  @UseGuards(JwtAuthGuard)
  markRead(@Req() req: RequestWithUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.notificationsService.markAsRead(req.user.sub, id);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete notification by ObjectId' })
  @UseGuards(JwtAuthGuard)
  remove(@Req() req: RequestWithUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.notificationsService.deleteOne(req.user.sub, id);
  }
}
