import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Employee } from './entities/employee.entity.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { PasswordHasher } from '@nestjs/authentication';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,

    private readonly passwordHasher: PasswordHasher,
  ) {}

  async create(createEmployeeDto: CreateEmployeeDto) {
    const { password, ...employeeData } = createEmployeeDto;

    const passwordHash = await this.passwordHasher.hash(password);

    const employee = this.employeeRepository.create({
      ...employeeData,
      passwordHash,
    });

    try {
      const savedEmployee = await this.employeeRepository.save(employee);

      const { passwordHash: _, ...result } = savedEmployee;

      return result;
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('Employee code or email already exists');
      }

      throw error;
    }
  }

  async findAll() {
    return this.employeeRepository.find();
  }

  async findOne(id: string) {
    const employee = await this.employeeRepository.findOne({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  async update(id: string, updateEmployeeDto: UpdateEmployeeDto) {
    const employee = await this.findOne(id);

    Object.assign(employee, updateEmployeeDto);

    try {
      return await this.employeeRepository.save(employee);
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('Employee code or email already exists');
      }

      throw error;
    }
  }

  async updateStatus(id: string, isActive: boolean) {
    const employee = await this.findOne(id);

    employee.isActive = isActive;

    return this.employeeRepository.save(employee);
  }

  async findByEmployeeCodeWithPassword(employeeCode: string) {
    return this.employeeRepository
      .createQueryBuilder('employee')
      .addSelect('employee.passwordHash')
      .where('employee.employeeCode = :employeeCode', {
        employeeCode,
      })
      .getOne();
  }
}
