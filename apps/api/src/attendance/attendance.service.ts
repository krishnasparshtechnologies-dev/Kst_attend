import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateAttendanceDto, QueryAttendanceDto } from '../dto/attendance.dto';
import { AttendanceEventType } from '@prisma/client';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async createAttendance(createAttendanceDto: CreateAttendanceDto) {
    const attendance = await this.prisma.attendanceEvent.create({
      data: {
        userId: createAttendanceDto.userId,
        eventType: createAttendanceDto.eventType as AttendanceEventType,
        location: createAttendanceDto.location,
        confidence: createAttendanceDto.confidence,
        metadata: createAttendanceDto.metadata,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
      },
    });

    return attendance;
  }

  async getAttendances(query: QueryAttendanceDto) {
    const where: any = {};

    if (query.userId) {
      where.userId = query.userId;
    }

    if (query.eventType) {
      where.eventType = query.eventType as AttendanceEventType;
    }

    if (query.startDate || query.endDate) {
      where.timestamp = {};
      if (query.startDate) {
        where.timestamp.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        where.timestamp.lte = new Date(query.endDate);
      }
    }

    const attendances = await this.prisma.attendanceEvent.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: {
        timestamp: 'desc',
      },
    });

    return attendances;
  }

  async getAttendanceById(id: number) {
    const attendance = await this.prisma.attendanceEvent.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
      },
    });

    return attendance;
  }

  async getUserAttendanceStats(userId: number) {
    const totalEvents = await this.prisma.attendanceEvent.count({
      where: { userId },
    });

    const eventsByType = await this.prisma.attendanceEvent.groupBy({
      by: ['eventType'],
      where: { userId },
      _count: {
        eventType: true,
      },
    });

    const latestEvent = await this.prisma.attendanceEvent.findFirst({
      where: { userId },
      orderBy: { timestamp: 'desc' },
    });

    return {
      userId,
      totalEvents,
      eventsByType,
      latestEvent,
    };
  }
}
