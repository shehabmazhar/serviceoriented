import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { AdjustStockBatchDto } from './dto/stock-adjustment.dto';
import { Product, ProductDocument } from './schemas/product.schema';

@Injectable()
export class InventoryService implements OnModuleInit {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
  ) {}

  async onModuleInit() {
    await this.seedCatalog();
  }

  private async seedCatalog() {
    const products = [
      {
        sku: 'NC-LAPTOP-01',
        name: 'AeroBook Pro 14"',
        category: 'Laptops',
        price: 1299,
        stock: 25,
        rating: 4.9,
        description: 'Lightweight aluminum workstation with 16GB RAM and 512GB NVMe SSD.',
      },
      {
        sku: 'NC-AUDIO-02',
        name: 'Pulse ANC Wireless Headphones',
        category: 'Audio',
        price: 249,
        stock: 60,
        rating: 4.7,
        description: 'Active noise-cancelling studio headphones with 40-hour battery life.',
      },
      {
        sku: 'NC-KEYB-03',
        name: 'TactileKey 75% Mechanical Keyboard',
        category: 'Accessories',
        price: 139,
        stock: 45,
        rating: 4.8,
        description: 'Hot-swappable wireless mechanical keyboard with gasket mount and PBT keycaps.',
      },
      {
        sku: 'NC-MON-04',
        name: 'UltraView 27" 4K USB-C Monitor',
        category: 'Monitors',
        price: 499,
        stock: 18,
        rating: 4.8,
        description: 'Color-calibrated IPS 4K display with 90W USB-C power delivery.',
      },
      {
        sku: 'NC-MOUSE-05',
        name: 'PrecisionGlide Pro Wireless Mouse',
        category: 'Accessories',
        price: 89,
        stock: 80,
        rating: 4.6,
        description: 'Ergonomic ultra-light mouse with 26,000 DPI optical sensor.',
      },
      {
        sku: 'NC-DOCK-06',
        name: 'ThunderHub 11-in-1 Dock',
        category: 'Accessories',
        price: 179,
        stock: 35,
        rating: 4.7,
        description: 'Dual 4K HDMI, 2.5G Ethernet, SD UHS-II, and 100W pass-through charging.',
      },
      {
        sku: 'SH-PS5-07',
        name: 'PlayStation 5 Slim 1TB Console',
        category: 'Consoles',
        price: 499,
        stock: 20,
        rating: 4.9,
        imageUrl: '/images/products/ps5.svg',
        description:
          'Ultra-high-speed 1TB NVMe SSD next-gen console with 4K ray tracing and DualSense wireless controller.',
      },
      {
        sku: 'SH-XBOX-08',
        name: 'Xbox Series X 1TB Console',
        category: 'Consoles',
        price: 479,
        stock: 22,
        rating: 4.8,
        imageUrl: '/images/products/xbox.svg',
        description:
          'True 4K 120FPS powerhouse console with 1TB custom SSD, Quick Resume, and Xbox wireless controller.',
      },
      {
        sku: 'SH-NSW-09',
        name: 'Nintendo Switch OLED Edition',
        category: 'Consoles',
        price: 349,
        stock: 30,
        rating: 4.9,
        imageUrl: '/images/products/nintendo-switch.svg',
        description:
          '7-inch vibrant OLED hybrid handheld and TV console with Neon Blue & Red Joy-Con controllers.',
      },
      {
        sku: 'SH-WII-10',
        name: 'Nintendo Wii Motion Family Bundle',
        category: 'Retro & Wii',
        price: 219,
        stock: 15,
        rating: 4.7,
        imageUrl: '/images/products/wii.svg',
        description:
          'Classic family motion-gaming console with dual wireless motion remotes, sensor bar, and sports pack.',
      },
      {
        sku: 'SH-PSP-11',
        name: 'PSP Collector Handheld Edition',
        category: 'Retro & Wii',
        price: 179,
        stock: 18,
        rating: 4.8,
        imageUrl: '/images/products/psp.svg',
        description:
          'Collector piano-black PlayStation Portable handheld with 4.3-inch widescreen display and memory card.',
      },
      {
        sku: 'SH-GAME-12',
        name: 'Cyber Odyssey PS5 / Xbox Disc Edition',
        category: 'Games',
        price: 69,
        stock: 55,
        rating: 4.9,
        imageUrl: '/images/products/game-ps5.svg',
        description:
          'AAA action-RPG physical disc edition with 4K HDR visuals, steelbook cover, and expansion pass.',
      },
      {
        sku: 'SH-GAME-13',
        name: 'Super Kart World Switch Cartridge',
        category: 'Games',
        price: 59,
        stock: 65,
        rating: 4.9,
        imageUrl: '/images/products/game-switch.svg',
        description:
          '48-track arcade multiplayer racing adventure cartridge for Nintendo Switch family and online play.',
      },
      {
        sku: 'SH-GAME-14',
        name: 'Pro RGB Gamepad & Charge Dock',
        category: 'Games',
        price: 89,
        stock: 40,
        rating: 4.8,
        imageUrl: '/images/products/games-bundle.svg',
        description:
          'Hall-effect wireless gaming controller with magnetic RGB charging dock for consoles and PC.',
      },
    ];

    let inserted = 0;
    for (const p of products) {
      const exists = await this.productModel.findOne({ sku: p.sku }).lean();
      if (!exists) {
        await this.productModel.create(p);
        inserted += 1;
      }
    }

    if (inserted > 0) {
      this.logger.log(`Seeded ${inserted} catalog products into novacart_inventory`);
    }
  }

  async findAll(category?: string) {
    const filter = category ? { category } : {};
    return this.productModel.find(filter).sort({ sku: 1 }).lean();
  }

  async findBySkuOrId(idOrSku: string) {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSku);
    const product = isObjectId
      ? await this.productModel.findById(idOrSku).lean()
      : await this.productModel.findOne({ sku: idOrSku }).lean();

    if (!product) {
      throw new NotFoundException(`Product ${idOrSku} not found in inventory`);
    }
    return product;
  }

  async createProduct(dto: CreateProductDto) {
    const sku = dto.sku.trim().toUpperCase();
    const existing = await this.productModel.findOne({ sku }).lean();
    if (existing) {
      throw new ConflictException(`Product with SKU ${sku} already exists`);
    }

    const created = await this.productModel.create({
      sku,
      name: dto.name.trim(),
      category: dto.category.trim(),
      price: dto.price,
      stock: dto.stock,
      description: dto.description.trim(),
      rating: dto.rating ?? 4.8,
      imageUrl: dto.imageUrl?.trim() || undefined,
    });
    return created.toObject();
  }

  async updateProduct(idOrSku: string, dto: UpdateProductDto) {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSku);
    const filter = isObjectId ? { _id: idOrSku } : { sku: idOrSku };
    const updated = await this.productModel
      .findOneAndUpdate(filter, { $set: dto }, { new: true })
      .lean();

    if (!updated) {
      throw new NotFoundException(`Product ${idOrSku} not found`);
    }
    return updated;
  }

  async deleteProduct(idOrSku: string) {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSku);
    const filter = isObjectId ? { _id: idOrSku } : { sku: idOrSku };
    const deleted = await this.productModel.findOneAndDelete(filter).lean();
    if (!deleted) {
      throw new NotFoundException(`Product ${idOrSku} not found`);
    }
    return { deleted: true, sku: deleted.sku };
  }

  async reserveStock(dto: AdjustStockBatchDto) {
    const reserved: Array<{ sku: string; name: string; unitPrice: number; quantity: number }> = [];

    try {
      for (const item of dto.items) {
        const updated = await this.productModel.findOneAndUpdate(
          { sku: item.sku, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { new: true },
        );

        if (!updated) {
          throw new BadRequestException(
            `Insufficient stock or unknown SKU: ${item.sku} (requested ${item.quantity})`,
          );
        }

        reserved.push({
          sku: updated.sku,
          name: updated.name,
          unitPrice: updated.price,
          quantity: item.quantity,
        });
      }
      return { reserved, status: 'RESERVED' };
    } catch (err) {
      // Compensating rollback for partial reservation
      for (const item of reserved) {
        await this.productModel.updateOne(
          { sku: item.sku },
          { $inc: { stock: item.quantity } },
        );
      }
      throw err;
    }
  }

  async releaseStock(dto: AdjustStockBatchDto) {
    for (const item of dto.items) {
      await this.productModel.updateOne(
        { sku: item.sku },
        { $inc: { stock: item.quantity } },
      );
    }
    return { released: dto.items, status: 'RELEASED' };
  }
}
