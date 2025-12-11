import { Controller, Post, Get, Body, Param, Query, ParseIntPipe, HttpException, HttpStatus } from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { FaceService } from '../face/face.service';
import { AttendanceGateway } from '../websocket/attendance.gateway';
import { CreateAttendanceDto, QueryAttendanceDto } from '../dto/attendance.dto';
import { VerifyFaceDto } from '../dto/face.dto';

@Controller('attendance')
export class AttendanceController {
  constructor(
    private readonly attendanceService: AttendanceService,
    private readonly faceService: FaceService,
    private readonly attendanceGateway: AttendanceGateway,
  ) {}

  @Post()
  async createAttendance(@Body() createAttendanceDto: CreateAttendanceDto) {
    const attendance = await this.attendanceService.createAttendance(createAttendanceDto);
    
    this.attendanceGateway.broadcastAttendanceEvent(attendance);
    
    return attendance;
  }

  @Post('verify-and-mark')
  async verifyAndMarkAttendance(@Body() verifyFaceDto: VerifyFaceDto) {
    const verificationResult = await this.faceService.verifyFace(verifyFaceDto.image);

    if (!verificationResult.matched) {
      throw new HttpException('Face not recognized', HttpStatus.UNAUTHORIZED);
    }

    const attendance = await this.attendanceService.createAttendance({
      userId: verificationResult.user_id,
      eventType: verifyFaceDto.eventType || 'ATTENDANCE_IN',
      location: verifyFaceDto.location,
      confidence: verificationResult.confidence,
      metadata: {
        embeddingId: verificationResult.embedding_id,
      },
    });

    this.attendanceGateway.broadcastAttendanceEvent(attendance);

    return {
      verification: verificationResult,
      attendance,
    };
  }

  @Get()
  async getAttendances(@Query() query: QueryAttendanceDto) {
    return this.attendanceService.getAttendances(query);
  }

  @Get(':id')
  async getAttendanceById(@Param('id', ParseIntPipe) id: number) {
    const attendance = await this.attendanceService.getAttendanceById(id);
    
    if (!attendance) {
      throw new HttpException('Attendance not found', HttpStatus.NOT_FOUND);
    }
    
    return attendance;
  }

  @Get('user/:userId/stats')
  async getUserAttendanceStats(@Param('userId', ParseIntPipe) userId: number) {
    return this.attendanceService.getUserAttendanceStats(userId);
  }
}
