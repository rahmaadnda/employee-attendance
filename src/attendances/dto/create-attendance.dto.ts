
import { IsEnum, IsString, IsNotEmpty } from 'class-validator';

import { AttendanceType } from '../entities/attendance.entity.js';

export class CreateAttendanceDto {
  @IsString()
  @IsNotEmpty()
  employeeCode: string;

  @IsEnum(AttendanceType)
  attendanceType: AttendanceType;
}
