import { Module } from '@nestjs/common';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { FaceModule } from '../face/face.module';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [FaceModule, WebsocketModule],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
