import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { randomInt } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { isValidObjectId, Model } from 'mongoose';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { CreateUserDto, UpdateUserAccessDto } from './dto/manage-user.dto';
import { RegisterDto } from './dto/register.dto';
import { EmailService } from './email.service';
import {
  ALL_PERMISSIONS,
  User,
  UserDocument,
  UserRole,
} from './schemas/user.schema';

export function defaultPermissionsForRole(role: UserRole): string[] {
  switch (role) {
    case 'admin':
      return [...ALL_PERMISSIONS];
    case 'delivery':
      return ['update_delivery', 'view_orders'];
    case 'customer_service':
      return ['support_tickets', 'manage_orders', 'view_orders'];
    case 'staff':
      return ['manage_orders', 'view_orders'];
    case 'customer':
    default:
      return ['shop', 'track_orders'];
  }
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {}

  async onModuleInit() {
    await this.seedDemoUsers();
  }

  private async seedDemoUsers() {
    const demoAccounts: Array<{
      fullName: string;
      email: string;
      password: string;
      role: UserRole;
    }> = [
      {
        fullName: 'Shehab Customer',
        email: 'shehab.customer@gmail.com',
        password: 'Customer123!',
        role: 'customer',
      },
      {
        fullName: 'Store Administrator',
        email: 'shehab.admin@outlook.com',
        password: 'Admin123!',
        role: 'admin',
      },
      {
        fullName: 'Express Delivery Driver',
        email: 'shehab.delivery@yahoo.com',
        password: 'Delivery123!',
        role: 'delivery',
      },
      {
        fullName: 'Customer Care Specialist',
        email: 'shehab.support@hotmail.com',
        password: 'Support123!',
        role: 'customer_service',
      },
      {
        fullName: 'Demo Customer',
        email: 'customer@novacart.dev',
        password: 'Customer123!',
        role: 'customer',
      },
      {
        fullName: 'Operations Admin',
        email: 'admin@novacart.dev',
        password: 'Admin123!',
        role: 'admin',
      },
    ];

    for (const acc of demoAccounts) {
      const defaults = defaultPermissionsForRole(acc.role);
      const exists = await this.userModel.findOne({ email: acc.email });
      if (!exists) {
        const passwordHash = await bcrypt.hash(acc.password, 10);
        await this.userModel.create({
          fullName: acc.fullName,
          email: acc.email,
          passwordHash,
          role: acc.role,
          permissions: defaults,
        });
        this.logger.log(`Seeded demo account: ${acc.email} (${acc.role})`);
      } else if (!exists.permissions || exists.permissions.length === 0) {
        exists.permissions = defaults;
        await exists.save();
      }
    }
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.userModel.findOne({ email }).lean();
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const role: UserRole = 'customer';
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await this.userModel.create({
      fullName: dto.fullName.trim(),
      email,
      passwordHash,
      role,
      permissions: defaultPermissionsForRole(role),
    });

    const user = this.sanitizeUser(created);
    const accessToken = await this.signToken(user);
    return { user, accessToken };
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();
    const userDoc = await this.userModel.findOne({ email });
    if (!userDoc) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, userDoc.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const user = this.sanitizeUser(userDoc);
    const accessToken = await this.signToken(user);
    return { user, accessToken };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.toLowerCase().trim();
    const userDoc = await this.userModel.findOne({ email });
    if (!userDoc) {
      return {
        sent: true,
        deliveryMode: 'none',
        message:
          'If an account exists with this email, a 6-digit verification code has been sent.',
      };
    }

    const code = String(randomInt(100000, 1000000));
    userDoc.resetCodeHash = await bcrypt.hash(code, 10);
    userDoc.resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await userDoc.save();

    const delivery = await this.emailService.sendPasswordResetEmail(
      userDoc.email,
      userDoc.fullName,
      code,
    );

    return {
      sent: true,
      deliveryMode: delivery.mode,
      ...(delivery.previewUrl ? { previewUrl: delivery.previewUrl } : {}),
      message:
        delivery.mode === 'smtp' || delivery.mode === 'resend'
          ? `A 6-digit reset verification code has been sent to ${userDoc.email}.`
          : delivery.mode === 'ethereal'
            ? `Test email dispatched for ${userDoc.email}. Open the inbox preview below to read your 6-digit code.`
            : 'Verification code generated on server (configure SMTP_USER/SMTP_PASS or RESEND_API_KEY to deliver to external inboxes).',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const email = dto.email.toLowerCase().trim();
    const userDoc = await this.userModel.findOne({ email });
    if (
      !userDoc ||
      !userDoc.resetCodeHash ||
      !userDoc.resetCodeExpiresAt ||
      userDoc.resetCodeExpiresAt.getTime() < Date.now()
    ) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    const codeValid = await bcrypt.compare(
      dto.code.trim(),
      userDoc.resetCodeHash,
    );
    if (!codeValid) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    userDoc.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    userDoc.resetCodeHash = undefined;
    userDoc.resetCodeExpiresAt = undefined;
    await userDoc.save();

    return {
      reset: true,
      message:
        'Password updated successfully. You can now sign in with your new password.',
    };
  }

  async getProfile(userId: string) {
    const userDoc = await this.userModel.findById(userId).lean();
    if (!userDoc) {
      throw new UnauthorizedException('User no longer exists');
    }
    return this.sanitizeUser(userDoc);
  }

  async listUsers() {
    const docs = await this.userModel.find().sort({ createdAt: -1 }).lean();
    return docs.map((d) => this.sanitizeUser(d));
  }

  async createUserByAdmin(dto: CreateUserDto) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.userModel.findOne({ email }).lean();
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const permissions =
      dto.permissions && dto.permissions.length > 0
        ? dto.permissions
        : defaultPermissionsForRole(dto.role);

    const created = await this.userModel.create({
      fullName: dto.fullName.trim(),
      email,
      passwordHash,
      role: dto.role,
      permissions,
    });

    return this.sanitizeUser(created);
  }

  async updateUserAccess(targetId: string, dto: UpdateUserAccessDto) {
    if (!isValidObjectId(targetId)) {
      throw new BadRequestException('Invalid user id');
    }
    const userDoc = await this.userModel.findById(targetId);
    if (!userDoc) {
      throw new NotFoundException('User not found');
    }

    if (dto.role) {
      userDoc.role = dto.role;
      if (!dto.permissions) {
        userDoc.permissions = defaultPermissionsForRole(dto.role);
      }
    }
    if (dto.permissions) {
      userDoc.permissions = Array.from(new Set(dto.permissions));
    }

    await userDoc.save();
    return this.sanitizeUser(userDoc);
  }

  async deleteUserByAdmin(currentUserId: string, targetId: string) {
    if (!isValidObjectId(targetId)) {
      throw new BadRequestException('Invalid user id');
    }
    if (currentUserId === targetId) {
      throw new BadRequestException('Cannot delete your own active admin account');
    }
    const deleted = await this.userModel.findByIdAndDelete(targetId).lean();
    if (!deleted) {
      throw new NotFoundException('User not found');
    }
    return { deleted: true, id: targetId };
  }

  async verifyToken(token: string) {
    const payload = await this.jwtService.verifyAsync(token, {
      secret: process.env.JWT_SECRET || 'novacart_dev_jwt_secret_2026',
    });
    return { valid: true, payload };
  }

  private sanitizeUser(user: {
    _id: unknown;
    fullName: string;
    email: string;
    role: UserRole;
    permissions?: string[];
  }) {
    const perms =
      user.permissions && user.permissions.length > 0
        ? user.permissions
        : defaultPermissionsForRole(user.role);
    return {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      permissions: perms,
    };
  }

  private async signToken(user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    permissions: string[];
  }) {
    return this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        permissions: user.permissions,
      },
      {
        secret: process.env.JWT_SECRET || 'novacart_dev_jwt_secret_2026',
        expiresIn: '7d',
      },
    );
  }
}
