import { IsEnum } from 'class-validator';

import { AttendanceType } from '../entities/attendance.entity.js';

import { Allow } from 'class-validator';

export class CreateAttendanceDto {
  @IsEnum(AttendanceType)
  attendanceType: AttendanceType;

  @Allow()
  photo?: string;
}
