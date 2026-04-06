import { randomUUID } from "crypto";
import { ITokenService, TokenPayload } from "../../domain/ports/ITokenService";
import type { FastifyInstance } from "fastify";
import type { Redis } from "ioredis";

const REFRESH_TOKEN_TTL = 604800; // 7 days in seconds

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly fastify: FastifyInstance,
    private readonly redis: Redis
  ) {}

  signAccessToken(payload: TokenPayload): string {
    return this.fastify.jwt.sign(
      { sub: payload.sub, role: payload.role, email: payload.email },
      { expiresIn: "30m" }
    );
  }

  verifyAccessToken(token: string): TokenPayload {
    const decoded = this.fastify.jwt.verify<TokenPayload>(token);
    return decoded;
  }

  async generateRefreshToken(userId: string): Promise<string> {
    const token = randomUUID();
    await this.redis.set(`refresh:${token}`, userId, "EX", REFRESH_TOKEN_TTL);
    // Also track by userId for revokeAll
    await this.redis.sadd(`user:refresh:${userId}`, token);
    await this.redis.expire(`user:refresh:${userId}`, REFRESH_TOKEN_TTL);
    return token;
  }

  async verifyRefreshToken(token: string): Promise<string | null> {
    return this.redis.get(`refresh:${token}`);
  }

  async revokeRefreshToken(token: string): Promise<void> {
    const userId = await this.redis.get(`refresh:${token}`);
    await this.redis.del(`refresh:${token}`);
    if (userId) {
      await this.redis.srem(`user:refresh:${userId}`, token);
    }
  }

  async revokeAllRefreshTokens(userId: string): Promise<void> {
    const tokens = await this.redis.smembers(`user:refresh:${userId}`);
    if (tokens.length > 0) {
      const pipeline = this.redis.pipeline();
      for (const token of tokens) {
        pipeline.del(`refresh:${token}`);
      }
      pipeline.del(`user:refresh:${userId}`);
      await pipeline.exec();
    }
  }
}
