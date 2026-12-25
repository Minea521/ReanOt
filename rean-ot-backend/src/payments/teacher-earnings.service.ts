import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Course } from '../entities/course/course.entity';
import { TEACHER_SHARE_RATE } from '../common/terms';

/** Months shown in the earnings chart (current month included). */
const CHART_MONTHS = 6;
/** Cambodia is UTC+7 all year (no DST). */
const PHNOM_PENH_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Earnings for a teacher's own courses. Amounts are the teacher's share (see TEACHER_SHARE_RATE)
 * unless named "gross". Totals come from the per-course running counters
 * (Course.teacherEarnings / totalEarnings); only the chart and the recent sales list read payment orders,
 * and those queries are bounded (last few months / last 100 sales).
 */
@Injectable()
export class TeacherEarningsService {
  constructor(
    @InjectRepository(Course) private readonly courses: Repository<Course>,
    private readonly db: DataSource,
  ) {}

  async getForTeacher(teacherId: string) {
    const courses = await this.courses.find({
      where: { teacherId },
      select: { id: true, title: true, price: true, studentCount: true, totalEarnings: true, teacherEarnings: true, status: true },
      order: { teacherEarnings: 'DESC', title: 'ASC' },
    });
    const monthKeys = this.lastMonthKeys(CHART_MONTHS);
    const totalEarnings = this.round(courses.reduce((s, c) => s + c.teacherEarnings, 0));
    const grossSales = this.round(courses.reduce((s, c) => s + c.totalEarnings, 0));

    if (!courses.length) {
      return {
        shareRate: TEACHER_SHARE_RATE,
        totalEarnings: 0,
        grossSales: 0,
        thisMonth: 0,
        lastMonth: 0,
        salesThisMonth: 0,
        monthly: monthKeys.map((month) => ({ month, amount: 0, sales: 0 })),
        courses: [],
        transactions: [],
      };
    }
    const courseIds = courses.map((c) => c.id);

    const monthRows: { month: string; amount: string; sales: number }[] = await this.db.query(
      `SELECT to_char(paid_at AT TIME ZONE 'Asia/Phnom_Penh', 'YYYY-MM') AS month,
              SUM(COALESCE(teacher_amount, ROUND(amount * $3, 2))) AS amount, COUNT(*)::int AS sales
         FROM payment_orders
        WHERE status = 'paid' AND course_id = ANY($1) AND paid_at >= $2
        GROUP BY 1`,
      [courseIds, this.monthStartUtc(monthKeys[0]!), TEACHER_SHARE_RATE],
    );
    const byMonth = new Map(monthRows.map((r) => [r.month, r]));
    const monthly = monthKeys.map((month) => ({
      month,
      amount: this.round(Number(byMonth.get(month)?.amount ?? 0)),
      sales: byMonth.get(month)?.sales ?? 0,
    }));

    const txRows: { bill_number: string; amount: string; teacher_amount: string; paid_at: Date; course_title: string; student_name: string | null }[] =
      await this.db.query(
        `SELECT o.bill_number, o.amount, COALESCE(o.teacher_amount, ROUND(o.amount * $2, 2)) AS teacher_amount,
                o.paid_at, c.title AS course_title, u.name AS student_name
           FROM payment_orders o
           JOIN courses c ON c.id = o.course_id
           LEFT JOIN users u ON u.id = o.user_id
          WHERE o.status = 'paid' AND o.course_id = ANY($1)
          ORDER BY o.paid_at DESC
          LIMIT 100`,
        [courseIds, TEACHER_SHARE_RATE],
      );

    const current = monthly[monthly.length - 1]!;
    const previous = monthly[monthly.length - 2]!;
    return {
      shareRate: TEACHER_SHARE_RATE,
      totalEarnings,
      grossSales,
      thisMonth: current.amount,
      lastMonth: previous.amount,
      salesThisMonth: current.sales,
      monthly,
      courses: courses.map((c) => ({
        id: c.id,
        title: c.title,
        price: c.price,
        studentCount: c.studentCount,
        grossSales: c.totalEarnings,
        totalEarnings: c.teacherEarnings,
        status: c.status,
      })),
      transactions: txRows.map((t) => ({
        id: t.bill_number,
        courseTitle: t.course_title,
        studentName: t.student_name ?? 'Deleted user',
        price: Number(t.amount),
        amount: Number(t.teacher_amount),
        paidAt: t.paid_at,
      })),
    };
  }

  /** 'YYYY-MM' keys for the last n months in Cambodia time, oldest first. */
  private lastMonthKeys(n: number) {
    const now = new Date(Date.now() + PHNOM_PENH_OFFSET_MS);
    const keys: string[] = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
    }
    return keys;
  }

  /** UTC instant at which a Cambodia-time month starts. */
  private monthStartUtc(key: string) {
    const [y, m] = key.split('-').map(Number);
    return new Date(Date.UTC(y!, m! - 1, 1) - PHNOM_PENH_OFFSET_MS);
  }

  private round(n: number) {
    return Math.round(n * 100) / 100;
  }
}
