import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CartItem } from '../entities/cart-item.entity';
import { Course } from '../entities/course/course.entity';
import { Enrollment } from '../entities/enrollment.entity';

import { UsersService } from '../users/users.service';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem)
    private readonly cart: Repository<CartItem>,
    @InjectRepository(Course)
    private readonly courses: Repository<Course>,
    @InjectRepository(Enrollment)
    private readonly enrollments: Repository<Enrollment>,
    private readonly users: UsersService,
  ) {}

  async getCart(userId: string) {
    const items = await this.cart.find({
      where: { userId },
      relations: { course: true },
    });
    return {
      items: items.map((i) => ({
        id: i.id,
        courseId: i.courseId,
        quantity: i.quantity,
        course: {
          id: i.course.id,
          title: i.course.title,
          price: i.course.price,
          teacherName: i.course.teacherName,
          thumbnailGradient: i.course.thumbnailGradient,
        },
      })),
      subtotal: items.reduce((s, i) => s + i.course.price * i.quantity, 0),
    };
  }

  async addItem(userId: string, courseId: string) {
    const course = await this.courses.findOne({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    const existing = await this.cart.findOne({ where: { userId, courseId } });
    if (existing) {
      existing.quantity += 1;
      return this.cart.save(existing);
    }
    return this.cart.save(this.cart.create({ userId, courseId, quantity: 1 }));
  }

  async removeItem(userId: string, courseId: string) {
    const r = await this.cart.delete({ userId, courseId });
    return { removed: (r.affected ?? 0) > 0 };
  }

  async clear(userId: string) {
    await this.cart.delete({ userId });
    return { cleared: true };
  }

  async checkout(userId: string) {
    const items = await this.cart.find({ where: { userId } });
    if (!items.length) {
      throw new BadRequestException('Cart is empty');
    }
    // Cart checkout never takes payment, so it may only enroll free courses.
    const courses = await this.courses.find({
      where: { id: In(items.map((i) => i.courseId)) },
    });
    if (courses.some((c) => c.price > 0)) {
      throw new BadRequestException('Paid courses must be bought from the course checkout page');
    }
    for (const item of items) {
      const exists = await this.enrollments.findOne({
        where: { userId, courseId: item.courseId },
      });
      if (!exists) {
        await this.enrollments.save(
          this.enrollments.create({ userId, courseId: item.courseId }),
        );
      }
    }
    const enrolledCount = items.length;
    await this.clear(userId);

    return { ok: true, enrolledCount };
  }

  async listEnrollments(userId: string) {
    const rows = await this.enrollments.find({
      where: { userId },
      relations: { course: true },
    });
    return rows.map((e) => ({
      id: e.id,
      enrolledAt: e.enrolledAt,
      course: {
        id: e.course.id,
        title: e.course.title,
        price: e.course.price,
        rating: e.course.rating,
        teacherName: e.course.teacherName,
        thumbnailGradient: e.course.thumbnailGradient,
        duration: e.course.duration,
        category: e.course.category,
      },
    }));
  }
}
