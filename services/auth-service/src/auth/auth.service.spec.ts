import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

interface MockUserDoc {
  _id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: 'customer';
  permissions: string[];
  resetCodeHash?: string;
  resetCodeExpiresAt?: Date;
  save: () => Promise<void>;
}

function createAuthServiceMocks() {
  const initialHash = bcrypt.hashSync('OldPass123!', 10);
  const store: Record<string, MockUserDoc> = {
    'shehab.customer@gmail.com': {
      _id: 'user-1',
      fullName: 'Shehab Customer',
      email: 'shehab.customer@gmail.com',
      passwordHash: initialHash,
      role: 'customer',
      permissions: ['shop', 'track_orders'],
      async save() {},
    },
  };

  const sentEmails: Array<{ to: string; fullName: string; code: string }> = [];

  const userModel = {
    findOne: async ({ email }: { email: string }) =>
      store[email.toLowerCase().trim()] || null,
  };

  const jwtService = {
    signAsync: async () => 'mock-jwt-token',
    verifyAsync: async () => ({ sub: 'user-1' }),
  };

  const emailService = {
    sendPasswordResetEmail: async (to: string, fullName: string, code: string) => {
      sentEmails.push({ to, fullName, code });
      return { mode: 'smtp' as const };
    },
  };

  const service = new AuthService(
    userModel as never,
    jwtService as never,
    emailService as never,
  );

  return { service, store, sentEmails };
}

describe('AuthService Forgot Password Unit Tests', () => {
  it('dispatches 6-digit verification code via email and resets password', async () => {
    const { service, store, sentEmails } = createAuthServiceMocks();

    const forgotRes = await service.forgotPassword({
      email: 'Shehab.Customer@gmail.com',
    });

    assert.equal(forgotRes.sent, true);
    assert.equal(forgotRes.deliveryMode, 'smtp');
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].to, 'shehab.customer@gmail.com');
    assert.match(sentEmails[0].code, /^\d{6}$/);

    const user = store['shehab.customer@gmail.com'];
    assert.ok(user.resetCodeHash);
    assert.ok(user.resetCodeExpiresAt && user.resetCodeExpiresAt.getTime() > Date.now());

    // Wrong code must fail
    await assert.rejects(
      () =>
        service.resetPassword({
          email: 'shehab.customer@gmail.com',
          code: '000000',
          newPassword: 'NewPass456!',
        }),
      BadRequestException,
    );

    // Valid code resets password and clears OTP fields
    const resetRes = await service.resetPassword({
      email: 'shehab.customer@gmail.com',
      code: sentEmails[0].code,
      newPassword: 'NewPass456!',
    });

    assert.equal(resetRes.reset, true);
    assert.equal(user.resetCodeHash, undefined);
    assert.equal(user.resetCodeExpiresAt, undefined);

    // Old password rejected, new password succeeds
    await assert.rejects(
      () =>
        service.login({
          email: 'shehab.customer@gmail.com',
          password: 'OldPass123!',
        }),
      UnauthorizedException,
    );

    const loginRes = await service.login({
      email: 'shehab.customer@gmail.com',
      password: 'NewPass456!',
    });
    assert.equal(loginRes.accessToken, 'mock-jwt-token');
  });

  it('handles unknown email gracefully without leaking user existence', async () => {
    const { service, sentEmails } = createAuthServiceMocks();

    const res = await service.forgotPassword({
      email: 'nonexistent@example.com',
    });

    assert.equal(res.sent, true);
    assert.equal(sentEmails.length, 0);
  });
});
