import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Head,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CoursesService } from './courses.service';
import { QueryCoursesDto } from './dto/query-courses.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CreateCourseReviewDto } from './dto/create-course-review.dto';
import { CreateLessonDto, SetRequiresPreviousDto } from './dto/create-lesson.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UserThrottlerGuard } from '../common/guards/user-throttler.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import type { Request, Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { SaveQuizDto } from './dto/create-quiz.dto';
import {
  ReorderLessonsDto,
  ReorderModulesDto,
  SaveModuleDto,
  SetModuleFreeDto,
} from './dto/course-module.dto';

@Controller('courses')
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get()
  list(@Query() q: QueryCoursesDto) {
    return this.courses.findAll(q);
  }

  @Get('categories')
  async categories() {
    const { data } = await this.courses.findAll({ limit: 500, offset: 0 });
    const set = new Set(data.map((c) => c.category).filter(Boolean));
    return { categories: [...set].sort() };
  }

  @Get('my-students')
  @UseGuards(JwtAuthGuard)
  async myStudents(@CurrentUser() user: User) {
    return this.courses.getTeacherStudents(user.id);
  }

  @Get('my-listings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  myListings(@CurrentUser() user: User) {
    return this.courses.listTeacherListings(user.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  create(@CurrentUser() user: User, @Body() dto: CreateCourseDto) {
    return this.courses.createForTeacher(user.id, user.name, dto);
  }

  @Post('admin/create')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async createByAdmin(@CurrentUser() user: User, @Body() dto: CreateCourseDto) {
    return this.courses.createForAdmin(user.id, user.name, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  patch(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCourseDto,
  ) {
    return this.courses.updateOwned(user.id, id, dto);
  }

  @Get(':id/owner-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  ownerStats(@CurrentUser() user: User, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.courses.getOwnerStats(user.id, id);
  }

  @Post(':id/preview-video/upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 250 * 1024 * 1024 },
    }),
  )
  uploadPreviewVideo(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFile()
    file: { buffer: Buffer; mimetype: string } | undefined,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('file is required (multipart field "file")');
    }
    const mime = file.mimetype || '';
    if (
      mime &&
      !mime.startsWith('video/') &&
      mime !== 'application/octet-stream'
    ) {
      throw new BadRequestException('file must be a video (e.g. MP4)');
    }
    return this.courses.uploadOwnedPreviewVideo(
      user.id,
      id,
      file.buffer,
      mime || 'video/mp4',
    );
  }

  @Post(':id/thumbnail/upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  uploadThumbnailImage(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFile()
    file: { buffer: Buffer; mimetype: string } | undefined,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('file is required (multipart field "file")');
    }
    return this.courses.uploadOwnedThumbnailImage(
      user.id,
      id,
      file.buffer,
      file.mimetype || '',
    );
  }

  @Post(':id/modules')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  createModule(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SaveModuleDto,
  ) {
    return this.courses.createModuleForOwner(user.id, id, dto);
  }

  // Declared before ':id/modules/:moduleId' so "reorder" isn't parsed as a module id.
  @Patch(':id/modules/reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  reorderModules(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReorderModulesDto,
  ) {
    return this.courses.reorderModules(user.id, id, dto.moduleIds);
  }

  @Patch(':id/modules/:moduleId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  renameModule(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @Body() dto: SaveModuleDto,
  ) {
    return this.courses.renameModuleForOwner(user.id, id, moduleId, dto);
  }

  @Patch(':id/modules/:moduleId/free')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  setModuleFree(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
    @Body() dto: SetModuleFreeDto,
  ) {
    return this.courses.setModuleFreeForOwner(user.id, id, moduleId, dto.isFree);
  }

  @Delete(':id/modules/:moduleId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  removeModule(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('moduleId', new ParseUUIDPipe()) moduleId: string,
  ) {
    return this.courses.removeModuleFromOwner(user.id, id, moduleId);
  }

  @Post(':id/lessons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  createLesson(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateLessonDto,
  ) {
    return this.courses.createLessonForOwner(user.id, id, dto);
  }

  @Post(':id/lessons/:lessonId/video/upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 250 * 1024 * 1024 },
    }),
  )
  uploadLessonVideo(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @UploadedFile()
    file: { buffer: Buffer; mimetype: string } | undefined,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('file is required (multipart field "file")');
    }
    const mime = file.mimetype || '';
    if (
      mime &&
      !mime.startsWith('video/') &&
      mime !== 'application/octet-stream'
    ) {
      throw new BadRequestException('file must be a video (e.g. MP4)');
    }
    return this.courses.uploadOwnedLessonVideo(
      user.id,
      id,
      lessonId,
      file.buffer,
      mime || 'video/mp4',
    );
  }

  @Post(':id/lessons/:lessonId/pdf/upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 50 * 1024 * 1024 },
    }),
  )
  uploadLessonPdf(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @UploadedFile()
    file: { buffer: Buffer; mimetype: string } | undefined,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('file is required (multipart field "file")');
    }
    const mime = file.mimetype || '';
    if (mime && mime !== 'application/pdf') {
      throw new BadRequestException('file must be a PDF document');
    }
    return this.courses.uploadOwnedLessonPdf(
      user.id,
      id,
      lessonId,
      file.buffer,
      mime || 'application/pdf',
    );
  }

  @Post(':id/resources/upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 50 * 1024 * 1024 },
    }),
  )
  uploadCourseResource(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFile()
    file:
      | { buffer: Buffer; mimetype: string; originalname?: string }
      | undefined,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('file is required (multipart field "file")');
    }
    return this.courses.uploadOwnedResourceFile(
      user.id,
      id,
      file.buffer,
      file.mimetype || 'application/octet-stream',
      file.originalname || 'file',
    );
  }

  @Get(':id/resources/:resourceId/download')
  @UseGuards(JwtAuthGuard)
  async downloadResource(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('resourceId', new ParseUUIDPipe()) resourceId: string,
  ) {
    return this.courses.getResourceDownloadUrl(user.id, id, resourceId);
  }

  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAllAdmin(@Query() q: QueryCoursesDto) {
    return this.courses.findAllAdmin(q);
  }

  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async removeAdmin(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.courses.removeAdmin(id);
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.courses.findOnePublic(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  remove(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.courses.removeOwned(user.id, id);
  }

  @Patch(':id/lessons/:lessonId/requires-previous')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  setLessonRequiresPrevious(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Body() dto: SetRequiresPreviousDto,
  ) {
    return this.courses.setLessonRequiresPreviousForOwner(user.id, id, lessonId, dto.requiresPrevious);
  }

  @Delete(':id/lessons/:lessonId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  removeLesson(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
  ) {
    return this.courses.removeLessonFromOwner(user.id, id, lessonId);
  }

  @Get(':id/learning')
  @UseGuards(JwtAuthGuard, UserThrottlerGuard)
  learning(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.courses.getLearningBundle(user.id, id);
  }

  @Get(':id/lessons/:lessonId/play-url')
  @UseGuards(JwtAuthGuard, UserThrottlerGuard)
  lessonPlayUrl(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
  ) {
    return this.courses.getLessonPlayUrl(user.id, id, lessonId);
  }

  @Get(':id/lessons/:lessonId/pdf-url')
  @UseGuards(JwtAuthGuard, UserThrottlerGuard)
  lessonPdfUrl(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
  ) {
    return this.courses.getLessonPdfUrl(user.id, id, lessonId);
  }

  @Post(':id/lessons/:lessonId/complete')
  @UseGuards(JwtAuthGuard, UserThrottlerGuard)
  lessonComplete(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
  ) {
    return this.courses.markLessonComplete(user.id, id, lessonId);
  }

  @Post(':id/reviews')
  @UseGuards(JwtAuthGuard)
  postReview(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateCourseReviewDto,
  ) {
    return this.courses.addCourseReview(user.id, id, dto);
  }

  @Head(':id/preview-video/stream')
  async previewVideoStreamHead(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ): Promise<void> {
    await this.courses.headPreviewVideoStream(id, res);
  }

  @Get(':id/reviews')
  getReviews(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.courses.getCourseReviews(
      id,
      limit ? Number(limit) : 5,
      offset ? Number(offset) : 0,
    );
  }

  @Get(':id/preview-video/stream')
  async previewVideoStream(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    await this.courses.pipePreviewVideoStream(id, req, res);
  }

  @Get(':id/preview-video')
  previewVideo(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.courses.getPreviewPlaybackUrl(id);
  }

  @Get(':id/thumbnail')
  async courseThumbnail(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ): Promise<void> {
    await this.courses.pipeThumbnailStream(id, res);
  }

  @Post(':id/lessons/:lessonId/quiz')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  saveLessonQuiz(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Body() dto: SaveQuizDto,
  ) {
    return this.courses.saveLessonQuiz(user.id, id, lessonId, dto);
  }

  @Get(':id/lessons/:lessonId/quiz')
  @UseGuards(JwtAuthGuard, UserThrottlerGuard)
  getLessonQuiz(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
  ) {
    return this.courses.getLessonQuiz(user.id, id, lessonId);
  }

  @Patch(':id/lessons/reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER)
  reorderLessons(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReorderLessonsDto,
  ) {
    return this.courses.reorderLessons(user.id, id, dto.lessonIds, dto.moduleId);
  }

}
