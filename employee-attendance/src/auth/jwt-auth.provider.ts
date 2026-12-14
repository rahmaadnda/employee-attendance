import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';

import { EmployeesService } from '../employees/employees.service.js';
import { Employee } from '../employees/entities/employee.entity.js';

@Injectable()
export class JwtAuth extends JwtBearerProvider<Employee> {
  constructor(
    private readonly employeesService: EmployeesService,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'attendance' });

    registry.registerProvider(this);
  }

  async validate({ sub }: JwtClaims) {
    if (!sub) {
      return null;
    }

    try {
      const employee = await this.employeesService.findOne(sub);

      if (!employee.isActive) {
        return null;
      }

      return employee;
    } catch {
      return null;
    }
  }
}