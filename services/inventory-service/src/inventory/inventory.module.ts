import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminJwtGuard } from './guards/admin-jwt.guard';
import { CustomerJwtGuard } from './guards/customer-jwt.guard';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { Product, ProductSchema } from './schemas/product.schema';
import { ProductReview, ProductReviewSchema } from './schemas/review.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: ProductReview.name, schema: ProductReviewSchema },
    ]),
  ],
  controllers: [InventoryController],
  providers: [InventoryService, AdminJwtGuard, CustomerJwtGuard],
  exports: [InventoryService],
})
export class InventoryModule {}
