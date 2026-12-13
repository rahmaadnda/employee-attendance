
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
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';

import { AttendancesService } from './attendances.service.js';
import { CreateAttendanceDto } from './dto/create-attendance.dto.js';
import { AttendanceQueryDto } from './dto/attendance-query.dto.js';

type UploadedPhoto = {
  path: string;
  mimetype: string;
  originalname: string;
  size: number;
};

@Controller('attendances')
export class AttendancesController {
  constructor(
    private readonly attendancesService: AttendancesService,
  ) {}

  // Submit attendance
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
    @Body() dto: CreateAttendanceDto,
    @UploadedFile() file: UploadedPhoto,
  ) {
    if (!file) {
      throw new BadRequestException('Photo evidence is required');
    }

    return this.attendancesService.create(dto, file.path);
  }

  // Get all attendance records (with optional filters)
  @Get()
  findAll(@Query() query: AttendanceQueryDto) {
    return this.attendancesService.findAll(query);
  }

  // Get one attendance record by ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.attendancesService.findOne(id);
  }

  // Get attendance history by employee code
  @Get('employee/:employeeCode')
  findByEmployee(@Param('employeeCode') employeeCode: string) {
    return this.attendancesService.findAll({ employeeCode });
  }
}
