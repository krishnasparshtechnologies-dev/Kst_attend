import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class AttendanceGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedClients = new Map<string, Socket>();

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
    this.connectedClients.set(client.id, client);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    this.connectedClients.delete(client.id);
  }

  @SubscribeMessage('subscribe-attendance')
  handleSubscribeAttendance(client: Socket, data: any) {
    console.log(`Client ${client.id} subscribed to attendance events`);
    client.join('attendance-updates');
    return { event: 'subscribed', data: { message: 'Successfully subscribed to attendance updates' } };
  }

  @SubscribeMessage('unsubscribe-attendance')
  handleUnsubscribeAttendance(client: Socket) {
    console.log(`Client ${client.id} unsubscribed from attendance events`);
    client.leave('attendance-updates');
    return { event: 'unsubscribed', data: { message: 'Successfully unsubscribed from attendance updates' } };
  }

  broadcastAttendanceEvent(attendance: any) {
    this.server.to('attendance-updates').emit('attendance-event', {
      event: 'new-attendance',
      data: attendance,
      timestamp: new Date().toISOString(),
    });
  }

  broadcastFaceVerification(verification: any) {
    this.server.to('attendance-updates').emit('face-verification', {
      event: 'face-verified',
      data: verification,
      timestamp: new Date().toISOString(),
    });
  }
}
