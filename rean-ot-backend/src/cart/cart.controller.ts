import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  UseGuards,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import { AddCartItemDto } from './dto/add-cart-item.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@CurrentUser() user: User) {
    return this.cart.getCart(user.id);
  }

  @Post('items')
  add(@CurrentUser() user: User, @Body() dto: AddCartItemDto) {
    return this.cart.addItem(user.id, dto.courseId);
  }

  @Delete('items/:courseId')
  remove(
    @CurrentUser() user: User,
    @Param('courseId', new ParseUUIDPipe()) courseId: string,
  ) {
    return this.cart.removeItem(user.id, courseId);
  }

  @Delete()
  clear(@CurrentUser() user: User) {
    return this.cart.clear(user.id);
  }

  @Post('checkout')
  checkout(@CurrentUser() user: User) {
    return this.cart.checkout(user.id);
  }
}

@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeLearningController {
  constructor(private readonly cart: CartService) {}

  @Get('courses')
  myCourses(@CurrentUser() user: User) {
    return this.cart.listEnrollments(user.id);
  }
}
