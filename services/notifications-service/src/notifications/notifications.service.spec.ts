import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ForbiddenException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

function createNotificationsServiceMocks() {
  const orderBroadcasts: unknown[] = [];
  const supportBroadcasts: unknown[] = [];

  const notificationModel = {
    create: async (doc: Record<string, unknown>) => ({
      _id: 'notif-1',
      ...doc,
      toObject: () => ({ _id: 'notif-1', ...doc }),
    }),
    updateMany: async () => ({ modifiedCount: 3 }),
  };

  const supportMessageModel = {
    create: async (doc: Record<string, unknown>) => ({
      _id: 'msg-1',
      ...doc,
      toObject: () => ({ _id: 'msg-1', ...doc }),
    }),
    find: () => ({
      sort: () => ({
        limit: () => ({
          lean: async () => [{ _id: 'msg-1', threadId: 'cust-1', message: 'Hello' }],
        }),
      }),
    }),
  };

  const gateway = {
    emitOrderEvent: (payload: unknown) => orderBroadcasts.push(payload),
    emitSupportMessage: (payload: unknown) => supportBroadcasts.push(payload),
  };

  const service = new NotificationsService(
    notificationModel as never,
    supportMessageModel as never,
    gateway as never,
  );

  return { service, orderBroadcasts, supportBroadcasts };
}

describe('NotificationsService Unit Tests', () => {
  it('persists incoming order event and emits WebSocket broadcast', async () => {
    const { service, orderBroadcasts } = createNotificationsServiceMocks();
    const saved = await service.createFromEvent({
      userId: 'cust-1',
      orderId: 'order-1',
      orderNumber: 'NC-123456-789',
      eventType: 'ORDER_CREATED',
      status: 'PENDING',
      title: 'Order Placed',
      message: 'Received',
    });

    assert.equal(saved.read, false);
    assert.equal(orderBroadcasts.length, 1);
  });

  it('persists support chat message and emits real-time support broadcast', async () => {
    const { service, supportBroadcasts } = createNotificationsServiceMocks();
    const saved = await service.postSupportMessage(
      { sub: 'cust-1', email: 'shehab.customer@gmail.com', role: 'customer', fullName: 'Shehab' },
      { message: 'Where is my PS5 shipment?' },
    );

    assert.equal(saved.threadId, 'cust-1');
    assert.equal(supportBroadcasts.length, 1);
  });

  it('forbids customers from posting to another customer thread', async () => {
    const { service } = createNotificationsServiceMocks();
    await assert.rejects(
      () =>
        service.postSupportMessage(
          { sub: 'cust-1', email: 'c1@gmail.com', role: 'customer' },
          { message: 'Sneaky message', threadId: 'cust-2' },
        ),
      ForbiddenException,
    );
  });
});
