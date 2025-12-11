import { Controller, Post, Put, Delete, Get, Body, Param, ParseIntPipe } from '@nestjs/common';
import { FaceService } from './face.service';
import { RegisterFaceDto, VerifyFaceDto, UpdateFaceDto } from '../dto/face.dto';

@Controller('face')
export class FaceController {
  constructor(private readonly faceService: FaceService) {}

  @Post('register')
  async registerFace(@Body() registerFaceDto: RegisterFaceDto) {
    return this.faceService.registerFace(registerFaceDto.userId, registerFaceDto.image);
  }

  @Post('verify')
  async verifyFace(@Body() verifyFaceDto: VerifyFaceDto) {
    return this.faceService.verifyFace(verifyFaceDto.image);
  }

  @Put('embeddings/:embeddingId')
  async updateEmbedding(
    @Param('embeddingId') embeddingId: string,
    @Body() updateFaceDto: UpdateFaceDto,
  ) {
    return this.faceService.updateFaceEmbedding(embeddingId, updateFaceDto.image);
  }

  @Delete('embeddings/:embeddingId')
  async deleteEmbedding(@Param('embeddingId') embeddingId: string) {
    return this.faceService.deleteFaceEmbedding(embeddingId);
  }

  @Get('embeddings/user/:userId')
  async getUserEmbeddings(@Param('userId', ParseIntPipe) userId: number) {
    return this.faceService.getUserEmbeddings(userId);
  }

  @Post('liveness')
  async checkLiveness(@Body('image') image: string) {
    return this.faceService.checkLiveness(image);
  }
}
