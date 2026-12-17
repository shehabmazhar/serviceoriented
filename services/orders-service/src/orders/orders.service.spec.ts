import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { OrdersService } from './orders.service';

function createOrdersServiceMocks() {
  const createdDocs: Record<string, unknown>[] = [];
  const releasedBatches: unknown[] = [];
  const emittedEvents: unknown[] = [];

  const orderModel = {
    create: async (doc: Record<string, unknown>) => {
      createdDocs.push(doc);
      return {
        _id: { toString: () => '67507a1b2f4e9c0012ab3456' },
        ...doc,
        toObject: () => ({ _id: '67507a1b2f4e9c0012ab3456', ...doc }),
      };
    },
    findById: async (id: string) => {
      if (id === 'shipped-id') {
        return {
          _id: id,
          userId: 'u-1',
          status: 'SHIPPED',
        };
      }
      return null;
    },
  };

  const inventoryClient = {
    reserveStock: async (items: Array<{ sku: string; quantity: number }>) =>
      items.map((i) => ({
        sku: i.sku,
        name: 'PlayStation 5 Slim 1TB Console',
        unitPrice: 500,
        quantity: i.quantity,
      })),
    releaseStock: async (items: unknown) => {
      releasedBatches.push(items);
    },
  };

  const notificationsClient = {
    emitOrderEvent: async (ev: unknown) => {
      emittedEvents.push(ev);
    },
  };

  const service = new OrdersService(
    orderModel as never,
    inventoryClient as never,
    notificationsClient as never,
  );

  return { service, createdDocs, releasedBatches, emittedEvents };
}

describe('OrdersService Unit Tests', () => {
  it('validates SHEHAB10 promo code and calculates 10% discount', () => {
    const { service } = createOrdersServiceMocks();
    const res = service.validatePromoCode('shehab10', 500);
    assert.equal(res.valid, true);
    assert.equal(res.code, 'SHEHAB10');
    assert.equal(res.discountAmount, 50);
    assert.equal(res.finalTotal, 450);
  });

  it('rejects GAMER20 below minimum subtotal of $100', () => {
    const { service } = createOrdersServiceMocks();
    assert.throws(
      () => service.validatePromoCode('GAMER20', 60),
      BadRequestException,
    );
  });

  it('creates order with promo discount and emits WebSocket notification', async () => {
    const { service, createdDocs, emittedEvents } = createOrdersServiceMocks();
    const order = await service.createOrder(
      { sub: 'u-1', email: 'shehab.customer@gmail.com', role: 'customer' },
      {
        items: [{ sku: 'SH-PS5-07', quantity: 1 }],
        shippingAddress: 'Cairo Smart Village',
        promoCode: 'GAMER20',
      },
    );

    assert.equal(order.subtotalAmount, 500);
    assert.equal(order.discountAmount, 100);
    assert.equal(order.totalAmount, 400);
    assert.equal(order.promoCode, 'GAMER20');
    assert.equal(createdDocs.length, 1);
    assert.equal(emittedEvents.length, 1);
  });

  it('prevents cancelling an order that is already SHIPPED', async () => {
    const { service } = createOrdersServiceMocks();
    await assert.rejects(
      () =>
        service.cancelOrder(
          { sub: 'u-1', email: 'shehab.customer@gmail.com', role: 'customer' },
          'shipped-id',
        ),
      BadRequestException,
    );
  });

  it('forbids staff accounts (admin, delivery, customer_service) from placing orders', async () => {
    const { service } = createOrdersServiceMocks();
    for (const role of ['admin', 'delivery', 'customer_service']) {
      await assert.rejects(
        () =>
          service.createOrder(
            { sub: 'staff-1', email: `${role}@shehabstore.com`, role },
            {
              items: [{ sku: 'SH-PS5-07', quantity: 1 }],
              shippingAddress: 'Cairo HQ',
            },
          ),
        ForbiddenException,
      );
    }
  });
});
