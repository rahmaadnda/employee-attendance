import {
  Body,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';

import { Public, TokenService } from '@nestjs/authentication';

import { LoginDto } from './dto/login.dto.js';
import { CredentialsService } from './credentials.service.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly tokenService: TokenService,
  ) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto) {
    const employee = await this.credentialsService.verify(
      body.employeeCode,
      body.password,
    );

    if (!employee) {
      throw new UnauthorizedException('Invalid employee code or password');
    }

    const token = await this.tokenService.issue(employee.id, {
      method: 'password',
      claims: {
        role: employee.role,
      },
    });

    return {
      accessToken: token.accessToken,
      employee: {
        id: employee.id,
        employeeCode: employee.employeeCode,
        name: employee.name,
        email: employee.email,
        role: employee.role,
      },
    };
  }
}
