import { IsString, IsInt, IsOptional, IsEnum } from 'class-validator';

export class RegisterFaceDto {
  @IsInt()
  userId: number;

  @IsString()
  image: string;
}

export class VerifyFaceDto {
  @IsString()
  image: string;

  @IsOptional()
  @IsEnum(['LOGIN', 'ATTENDANCE_IN', 'ATTENDANCE_OUT', 'GATE_ENTRY'])
  eventType?: string;

  @IsOptional()
  @IsString()
  location?: string;
}

export class UpdateFaceDto {
  @IsString()
  image: string;
}
