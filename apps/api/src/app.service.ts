import { Injectable } from "@nestjs/common";
import { User } from "@repo/types";

@Injectable()
export class AppService {
  getHello(): string {
    const user: User = { id: "1", email: "test@example.com" };
    return `Hello World! User: ${user.email}`;
  }
}
