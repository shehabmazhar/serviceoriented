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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { CreateProductReviewDto } from './dto/review.dto';
import { AdjustStockBatchDto } from './dto/stock-adjustment.dto';
import { AdminJwtGuard } from './guards/admin-jwt.guard';
import { CustomerJwtGuard, CustomerJwtPayload } from './guards/customer-jwt.guard';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory & Reviews')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('products')
  @ApiOperation({ summary: 'List all catalog products (optional ?category filter)' })
  findAll(@Query('category') category?: string) {
    return this.inventoryService.findAll(category);
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Get product details by SKU or MongoDB ObjectId' })
  findOne(@Param('id') id: string) {
    return this.inventoryService.findBySkuOrId(id);
  }

  @Get('products/:id/reviews')
  @ApiOperation({ summary: 'Get verified customer reviews and average rating for a product' })
  getReviews(@Param('id') id: string) {
    return this.inventoryService.getProductReviews(id);
  }

  @Post('products/:id/reviews')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a new verified customer review for a product' })
  @UseGuards(CustomerJwtGuard)
  addReview(
    @Param('id') id: string,
    @Req() req: { user: CustomerJwtPayload },
    @Body() dto: CreateProductReviewDto,
  ) {
    return this.inventoryService.addProductReview(id, req.user, dto);
  }

  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new product SKU (Admin only)' })
  @Post('products')
  createProduct(@Body() dto: CreateProductDto) {
    return this.inventoryService.createProduct(dto);
  }

  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update product price, stock, or metadata (Admin only)' })
  @Patch('products/:id')
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.inventoryService.updateProduct(id, dto);
  }

  @UseGuards(AdminJwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete product SKU (Admin only)' })
  @Delete('products/:id')
  deleteProduct(@Param('id') id: string) {
    return this.inventoryService.deleteProduct(id);
  }

  @Post('reserve')
  @ApiOperation({ summary: 'Atomically reserve stock for an order (Saga step)' })
  reserve(@Body() dto: AdjustStockBatchDto) {
    return this.inventoryService.reserveStock(dto);
  }

  @Post('release')
  @ApiOperation({ summary: 'Compensating stock release when order fails or is cancelled' })
  release(@Body() dto: AdjustStockBatchDto) {
    return this.inventoryService.releaseStock(dto);
  }
}
