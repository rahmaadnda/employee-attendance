
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Attendance, AttendanceType } from './entities/attendance.entity.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { CreateAttendanceDto } from './dto/create-attendance.dto.js';

@Injectable()
export class AttendancesService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,

    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  async create(
    dto: CreateAttendanceDto,
    photoPath: string,
  ) {
    // find employee
    const employee = await this.employeeRepository.findOne({
      where: {
        employeeCode: dto.employeeCode,
        isActive: true,
      },
    });

    if (!employee) {
      throw new NotFoundException('Active employee not found');
    }

    // get current server date and time
    const now = new Date();

    const attendanceDate = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');

    // check if this attendance type already exists
    const existingAttendance = await this.attendanceRepository.findOne({
      where: {
        employee: { id: employee.id },
        attendanceDate,
        attendanceType: dto.attendanceType,
      },
    });

    if (existingAttendance) {
      throw new ConflictException(
        `${dto.attendanceType} already submitted today`,
      );
    }

    // validate check-in before check-out
    if (dto.attendanceType === AttendanceType.CHECK_OUT) {
      const checkIn = await this.attendanceRepository.findOne({
        where: {
          employee: { id: employee.id },
          attendanceDate,
          attendanceType: AttendanceType.CHECK_IN,
        },
      });

      if (!checkIn) {
        throw new BadRequestException(
          'You must check in before checking out',
        );
      }
    }

    // save attendance
    const attendance = this.attendanceRepository.create({
      employee,
      attendanceDate,
      attendanceType: dto.attendanceType,
      submittedAt: now,
      photoPath,
    });

    try {
      return await this.attendanceRepository.save(attendance);
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException(
          'Attendance already submitted today',
        );
      }

      throw error;
    }
  }
}
