import { Module } from '@nestjs/common';

import { AuthController } from './auth.controller.js';
import { CredentialsService } from './credentials.service.js';
import { JwtAuth } from './jwt-auth.provider.js';

import { EmployeesModule } from '../employees/employees.module.js';

@Module({
  imports: [EmployeesModule],
  controllers: [AuthController],
  providers: [CredentialsService, JwtAuth],
})
export class AuthModule {}
