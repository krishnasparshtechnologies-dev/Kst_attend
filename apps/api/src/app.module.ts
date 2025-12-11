import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { DatabaseModule } from "./database/database.module";
import { FaceModule } from "./face/face.module";
import { AttendanceModule } from "./attendance/attendance.module";
import { WebsocketModule } from "./websocket/websocket.module";

@Module({
  imports: [DatabaseModule, FaceModule, AttendanceModule, WebsocketModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
