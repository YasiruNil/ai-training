import { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";
import { Redis } from "ioredis";

export function healthRoutes(prisma: PrismaClient, redis: Redis) {
  return async (fastify: FastifyInstance) => {
    fastify.get("/", { config: { public: true } }, async (_request, reply) => {
      let dbStatus = "connected";
      let redisStatus = "connected";

      try {
        await prisma.$queryRaw`SELECT 1`;
      } catch {
        dbStatus = "error";
      }

      try {
        await redis.ping();
      } catch {
        redisStatus = "error";
      }

      const status = dbStatus === "connected" && redisStatus === "connected" ? "ok" : "degraded";
      const code = status === "ok" ? 200 : 503;

      return reply.status(code).send({
        data: { status, db: dbStatus, redis: redisStatus },
      });
    });
  };
}
