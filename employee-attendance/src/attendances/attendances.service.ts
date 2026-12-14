import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  Employee,
  EmployeeRole,
} from '../employees/entities/employee.entity.js';
import { Attendance, AttendanceType } from './entities/attendance.entity.js';
import { CreateAttendanceDto } from './dto/create-attendance.dto.js';
import { AttendanceQueryDto } from './dto/attendance-query.dto.js';

@Injectable()
export class AttendancesService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,

    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  async create(
    employeeId: string,
    dto: CreateAttendanceDto,
    photoPath: string,
  ) {
    // find employee
    const employee = await this.employeeRepository.findOne({
      where: {
        id: employeeId,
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

    // check if this attendance type already exists today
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
        throw new BadRequestException('You must check in before checking out');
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
        throw new ConflictException('Attendance already submitted today');
      }

      throw error;
    }
  }

  async findAll(
    employeeId: string,
    role: EmployeeRole,
    query: AttendanceQueryDto,
  ) {
    const queryBuilder = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.employee', 'employee')
      .orderBy('attendance.attendanceDate', 'DESC')
      .addOrderBy('attendance.submittedAt', 'DESC');

    // only admin can see other's records
    if (role !== EmployeeRole.ADMIN) {
      queryBuilder.andWhere('employee.id = :employeeId', { employeeId });
    }

    // filter for attendance management
    if (query.employeeCode) {
      queryBuilder.andWhere('employee.employeeCode = :employeeCode', {
        employeeCode: query.employeeCode,
      });
    }

    if (query.date) {
      queryBuilder.andWhere('attendance.attendanceDate = :date', {
        date: query.date,
      });
    }

    if (query.startDate) {
      queryBuilder.andWhere('attendance.attendanceDate >= :startDate', {
        startDate: query.startDate,
      });
    }

    if (query.endDate) {
      queryBuilder.andWhere('attendance.attendanceDate <= :endDate', {
        endDate: query.endDate,
      });
    }

    if (query.attendanceType) {
      queryBuilder.andWhere('attendance.attendanceType = :attendanceType', {
        attendanceType: query.attendanceType,
      });
    }

    return queryBuilder.getMany();
  }

  async findOne(id: string, employeeId: string, role: EmployeeRole) {
    const whereCondition =
      role === EmployeeRole.ADMIN
        ? { id }
        : {
            id,
            employee: { id: employeeId },
          };

    const attendance = await this.attendanceRepository.findOne({
      where: whereCondition,
      relations: {
        employee: true,
      },
    });

    if (!attendance) {
      throw new NotFoundException('Attendance record not found');
    }

    return attendance;
  }
}
