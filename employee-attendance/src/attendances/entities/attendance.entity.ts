import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';

import type { Employee } from '../../employees/entities/employee.entity.js';

export enum AttendanceType {
  CHECK_IN = 'CHECK_IN',
  CHECK_OUT = 'CHECK_OUT',
}

@Entity('attendances')
@Unique(['employee', 'attendanceDate', 'attendanceType'])
export class Attendance {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @ManyToOne('Employee', 'attendances', {
    nullable: false,
  })
  @JoinColumn({ name: 'employee_id' })
  employee: Employee;

  @Column({ name: 'attendance_date', type: 'date' })
  attendanceDate: string;

  @Column({
    name: 'attendance_type',
    type: 'enum',
    enum: AttendanceType,
  })
  attendanceType: AttendanceType;

  @Column({ name: 'submitted_at', type: 'datetime' })
  submittedAt: Date;

  @Column({ name: 'photo_path', length: 500 })
  photoPath: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
