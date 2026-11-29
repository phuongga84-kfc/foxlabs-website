import { BadRequestException, Controller, Delete, Get, Param, Patch, Post, Query, Res, UploadedFile, UseGuards, UseInterceptors, Body } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { StudentDto } from './student.dto';
import { StudentsService } from './students.service';
@UseGuards(JwtAuthGuard)
@Controller('classes/:classId/students')
export class StudentsController {
  constructor(private service: StudentsService) {}
  @Get() list(@Param('classId') id: string, @Query('search') search: string, @CurrentUser() user: any) { return this.service.list(id, user, search); }
  @Post() create(@Param('classId') id: string, @Body() dto: StudentDto, @CurrentUser() user: any) { return this.service.create(id, dto, user); }
  @Patch(':studentId') update(@Param('classId') id: string, @Param('studentId') studentId: string, @Body() dto: StudentDto, @CurrentUser() user: any) { return this.service.update(id, studentId, dto, user); }
  @Delete(':studentId') remove(@Param('classId') id: string, @Param('studentId') studentId: string, @CurrentUser() user: any) { return this.service.remove(id, studentId, user); }
  @Get('template') async template(@Param('classId') id: string, @CurrentUser() user: any, @Res() res: Response) { const data = await this.service.workbook(id, user, true); res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); res.setHeader('Content-Disposition', 'attachment; filename="foxlabs-student-template.xlsx"'); res.send(Buffer.from(data)); }
  @Get('export') async export(@Param('classId') id: string, @Query('fields') fields: string, @CurrentUser() user: any, @Res() res: Response) { const data = await this.service.workbook(id, user, false, fields?.split(',') || undefined); res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); res.setHeader('Content-Disposition', 'attachment; filename="foxlabs-students.xlsx"'); res.send(Buffer.from(data)); }
  @Post('import') @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 8 * 1024 * 1024 } })) importFile(@Param('classId') id: string, @UploadedFile() file: Express.Multer.File, @CurrentUser() user: any) { if (file && !/\.xlsx$/i.test(file.originalname)) throw new BadRequestException('Chỉ hỗ trợ file .xlsx.'); return this.service.import(id, file, user); }
}
