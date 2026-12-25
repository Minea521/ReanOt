import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThan, Repository } from 'typeorm';
import { Request } from '../entities/request.entity';
import { RequestResponse } from '../entities/request-response.entity';
import { Course } from '../entities/course/course.entity';
import { User } from '../entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';
import { CreateRequestDto } from './dto/create-request.dto';
import { CreateResponseDto } from './dto/create-response.dto';
import { MinioInfraService } from '../infra/minio-infra.service';

/** Open requests one person may have at a time; closing one frees a slot. */
export const MAX_OPEN_REQUESTS = 5;
/** New requests per person per 24h, so closing and re-posting can't be used to spam. */
const MAX_NEW_REQUESTS_PER_DAY = 10;

@Injectable()
export class RequestsService {
  constructor(
    @InjectRepository(Request)
    private readonly requestRepository: Repository<Request>,
    @InjectRepository(RequestResponse)
    private readonly responseRepository: Repository<RequestResponse>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    private readonly minioService: MinioInfraService,
  ) {}

  /** Public board: open requests only. */
  async findAll() {
    const requests = await this.requestRepository.find({
      where: { status: 'open' },
      relations: { student: true },
      order: { createdAt: 'DESC' },
    });
    return this.toViews(requests);
  }

  async create(dto: CreateRequestDto, userId: string) {
    const [open, recent] = await Promise.all([
      this.requestRepository.count({ where: { student: { id: userId }, status: 'open' } }),
      this.requestRepository.count({
        where: { student: { id: userId }, createdAt: MoreThan(new Date(Date.now() - 86_400_000)) },
      }),
    ]);
    if (open >= MAX_OPEN_REQUESTS) {
      throw new BadRequestException(
        `You can have at most ${MAX_OPEN_REQUESTS} open requests. Close one to post a new request.`,
      );
    }
    if (recent >= MAX_NEW_REQUESTS_PER_DAY) {
      throw new HttpException('You have posted too many requests today. Please try again tomorrow.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const request = this.requestRepository.create({
      subject: dto.subject.trim(),
      title: dto.title.trim(),
      description: dto.description.trim(),
      location: 'online',
      status: 'open',
      student: { id: userId },
    });
    const saved = await this.requestRepository.save(request);
    return this.toView(saved, 0);
  }

  /** The caller's own requests (all statuses). */
  async findByStudent(userId: string) {
    const requests = await this.requestRepository.find({
      where: { student: { id: userId } },
      relations: { student: true },
      order: { createdAt: 'DESC' },
    });
    return this.toViews(requests);
  }

  /** Owner closes their own request; it disappears from the public board. */
  async close(id: string, userId: string) {
    const req = await this.requestRepository.findOne({ where: { id }, relations: { student: true } });
    if (!req) throw new NotFoundException('Request not found');
    if (req.student?.id !== userId) throw new ForbiddenException('You can only close your own requests');
    if (req.status !== 'closed') {
      req.status = 'closed';
      await this.requestRepository.save(req);
    }
    return this.toView(req, await this.responseRepository.count({ where: { requestId: id } }));
  }

  /** A teacher answers an open request (once), optionally linking one of their published courses. */
  async respond(requestId: string, teacherId: string, dto: CreateResponseDto) {
    const req = await this.requestRepository.findOne({ where: { id: requestId }, relations: { student: true } });
    if (!req || req.status !== 'open') throw new NotFoundException('This request is no longer open');
    if (req.student?.id === teacherId) throw new BadRequestException('You cannot respond to your own request');

    if (dto.courseId) {
      const course = await this.courseRepository.findOne({
        where: { id: dto.courseId, teacherId, status: 'published' },
        select: { id: true },
      });
      if (!course) throw new BadRequestException('You can only link one of your own published courses');
    }
    if (await this.responseRepository.exists({ where: { requestId, teacherId } })) {
      throw new ConflictException('You have already responded to this request');
    }

    const saved = await this.responseRepository.save(
      this.responseRepository.create({
        requestId,
        teacherId,
        courseId: dto.courseId ?? null,
        message: dto.message.trim(),
      }),
    );
    return { id: saved.id, createdAt: saved.createdAt };
  }

  /** Responses are visible to the request's owner and to admins only. */
  async findResponses(requestId: string, viewer: User) {
    const req = await this.requestRepository.findOne({ where: { id: requestId }, relations: { student: true } });
    if (!req) throw new NotFoundException('Request not found');
    if (req.student?.id !== viewer.id && viewer.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only the person who posted this request can see its responses');
    }

    const rows = await this.responseRepository.find({
      where: { requestId },
      relations: { teacher: { teacherProfile: true }, course: true },
      order: { createdAt: 'ASC' },
    });
    return rows.map((r) => ({
      id: r.id,
      message: r.message,
      createdAt: r.createdAt,
      teacher: {
        name: r.teacher?.name ?? 'Teacher',
        avatarColor: r.teacher?.avatarColor || 'bg-blue-600',
        // Public profile id (teachers table), for the /teacher/profile/:id link.
        profileId: r.teacher?.teacherProfile?.id ?? null,
      },
      course:
        r.course && r.course.status === 'published'
          ? { id: r.course.id, title: r.course.title, price: r.course.price }
          : null,
    }));
  }

  /** Admin moderation: permanently removes a request. */
  async remove(id: string) {
    const res = await this.requestRepository.delete({ id });
    if (!res.affected) throw new NotFoundException('Request not found');
    return { deleted: true };
  }

  private async toViews(requests: Request[]) {
    const counts = new Map<string, number>();
    if (requests.length) {
      const rows: { request_id: string; count: number }[] = await this.responseRepository
        .createQueryBuilder('r')
        .select('r.request_id', 'request_id')
        .addSelect('COUNT(*)::int', 'count')
        .where({ requestId: In(requests.map((q) => q.id)) })
        .groupBy('r.request_id')
        .getRawMany();
      for (const row of rows) counts.set(row.request_id, row.count);
    }
    return Promise.all(requests.map((req) => this.toView(req, counts.get(req.id) ?? 0)));
  }

  /** Public shape: no email or other contact details; budget/schedule/location are hidden for now. */
  private async toView(req: Request, responseCount: number) {
    const avatarUrl = await this.minioService.getAvatarUrl(req.student?.avatar);

    return {
      id: req.id,
      subject: req.subject,
      title: req.title,
      description: req.description,
      status: req.status,
      createdAt: req.createdAt,
      responseCount,
      student: req.student
        ? {
            id: req.student.id,
            name: req.student.name,
            avatarUrl,
            avatarColor: req.student.avatarColor || 'bg-blue-600',
          }
        : null,
    };
  }
}
