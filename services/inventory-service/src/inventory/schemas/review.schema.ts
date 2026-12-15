import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProductReviewDocument = HydratedDocument<ProductReview>;

@Schema({ timestamps: true, collection: 'product_reviews' })
export class ProductReview {
  @Prop({ required: true, index: true, trim: true })
  sku!: string;

  @Prop({ required: true, trim: true })
  authorName!: string;

  @Prop({ required: true, trim: true })
  authorEmail!: string;

  @Prop({ required: true, min: 1, max: 5 })
  rating!: number;

  @Prop({ required: true, trim: true })
  comment!: string;

  @Prop({ default: true })
  verifiedPurchase!: boolean;
}

export const ProductReviewSchema = SchemaFactory.createForClass(ProductReview);
