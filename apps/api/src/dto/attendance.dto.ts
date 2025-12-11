import { IsInt, IsEnum, IsOptional, IsString, IsNumber, IsDateString } from 'class-validator';

export class CreateAttendanceDto {
  @IsInt()
  userId: number;

  @IsEnum(['LOGIN', 'ATTENDANCE_IN', 'ATTENDANCE_OUT', 'GATE_ENTRY'])
  eventType: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsNumber()
  confidence?: number;

  @IsOptional()
  metadata?: any;
}

export class QueryAttendanceDto {
  @IsOptional()
  @IsInt()
  userId?: number;

  @IsOptional()
  @IsEnum(['LOGIN', 'ATTENDANCE_IN', 'ATTENDANCE_OUT', 'GATE_ENTRY'])
  eventType?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
