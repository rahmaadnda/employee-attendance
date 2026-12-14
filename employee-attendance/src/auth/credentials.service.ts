import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';

import { EmployeesService } from '../employees/employees.service.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly employeesService: EmployeesService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async verify(employeeCode: string, password: string) {
    const employee =
      await this.employeesService.findByEmployeeCodeWithPassword(
        employeeCode,
      );

    const valid = await this.passwordHasher.verify(
      password,
      employee?.passwordHash,
    );

    if (!valid || !employee || !employee.isActive) {
      return null;
    }

    return employee;
  }
}