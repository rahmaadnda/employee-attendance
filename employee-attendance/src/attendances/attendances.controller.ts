import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';

import { CurrentUser } from '@nestjs/authentication';

import { AttendancesService } from './attendances.service.js';
import { CreateAttendanceDto } from './dto/create-attendance.dto.js';
import { AttendanceQueryDto } from './dto/attendance-query.dto.js';
import {
  Employee,
  EmployeeRole,
} from '../employees/entities/employee.entity.js';

type UploadedPhoto = {
  path: string;
  mimetype: string;
  originalname: string;
  size: number;
};

@Controller('attendances')
export class AttendancesController {
  constructor(private readonly attendancesService: AttendancesService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: diskStorage({
        destination: './uploads/attendance',
        filename: (req, file, callback) => {
          const filename = `${randomUUID()}${extname(file.originalname)}`;
          callback(null, filename);
        },
      }),
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  async create(
    @CurrentUser() employee: Employee,
    @Body() dto: CreateAttendanceDto,
    @UploadedFile() file: UploadedPhoto,
  ) {
    if (employee.role !== EmployeeRole.EMPLOYEE) {
      throw new ForbiddenException('Admins cannot submit attendance');
    }

    if (!file) {
      throw new BadRequestException('Photo evidence is required');
    }

    return this.attendancesService.create(employee.id, dto, file.path);
  }

  @Get()
  findAll(
    @CurrentUser() employee: Employee,
    @Query() query: AttendanceQueryDto,
  ) {
    return this.attendancesService.findAll(employee.id, employee.role, query);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() employee: Employee) {
    return this.attendancesService.findOne(id, employee.id, employee.role);
  }
}
