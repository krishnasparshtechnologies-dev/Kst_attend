import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class FaceService {
  private readonly faceServiceUrl = process.env.FACE_SERVICE_URL || 'http://face-service:8000';

  constructor(
    private readonly httpService: HttpService,
    private readonly prisma: PrismaService,
  ) {}

  async registerFace(userId: number, image: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.faceServiceUrl}/face/embeddings`, {
          user_id: userId,
          image,
        }),
      );

      const { embedding_id, s3_key } = response.data;

      const faceEmbedding = await this.prisma.faceEmbedding.create({
        data: {
          userId,
          embeddingId: embedding_id,
          s3ImageKey: s3_key,
        },
      });

      return {
        success: true,
        embeddingId: embedding_id,
        faceEmbedding,
      };
    } catch (error) {
      throw new HttpException(
        error.response?.data?.detail || 'Failed to register face',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async verifyFace(image: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.faceServiceUrl}/face/verify`, {
          image,
        }),
      );

      return response.data;
    } catch (error) {
      throw new HttpException(
        error.response?.data?.detail || 'Failed to verify face',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async updateFaceEmbedding(embeddingId: string, image: string) {
    try {
      const existingEmbedding = await this.prisma.faceEmbedding.findUnique({
        where: { embeddingId },
      });

      if (!existingEmbedding) {
        throw new HttpException('Face embedding not found', HttpStatus.NOT_FOUND);
      }

      const response = await firstValueFrom(
        this.httpService.put(`${this.faceServiceUrl}/face/embeddings/${embeddingId}`, {
          image,
        }),
      );

      const { embedding_id, s3_key } = response.data;

      const updatedEmbedding = await this.prisma.faceEmbedding.update({
        where: { embeddingId },
        data: {
          embeddingId: embedding_id,
          s3ImageKey: s3_key,
        },
      });

      return {
        success: true,
        embeddingId: embedding_id,
        faceEmbedding: updatedEmbedding,
      };
    } catch (error) {
      throw new HttpException(
        error.response?.data?.detail || 'Failed to update face embedding',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async deleteFaceEmbedding(embeddingId: string) {
    try {
      const existingEmbedding = await this.prisma.faceEmbedding.findUnique({
        where: { embeddingId },
      });

      if (!existingEmbedding) {
        throw new HttpException('Face embedding not found', HttpStatus.NOT_FOUND);
      }

      await firstValueFrom(
        this.httpService.delete(`${this.faceServiceUrl}/face/embeddings/${embeddingId}`),
      );

      await this.prisma.faceEmbedding.delete({
        where: { embeddingId },
      });

      return {
        success: true,
        message: 'Face embedding deleted successfully',
      };
    } catch (error) {
      throw new HttpException(
        error.response?.data?.detail || 'Failed to delete face embedding',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getUserEmbeddings(userId: number) {
    const embeddings = await this.prisma.faceEmbedding.findMany({
      where: { userId },
    });

    return embeddings;
  }

  async checkLiveness(image: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(`${this.faceServiceUrl}/face/liveness`, {
          image,
        }),
      );

      return response.data;
    } catch (error) {
      throw new HttpException(
        error.response?.data?.detail || 'Failed to check liveness',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
