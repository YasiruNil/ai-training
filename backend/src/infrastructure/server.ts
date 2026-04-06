import Fastify from "fastify";
import fastifyJwt from "@fastify/jwt";
import fastifyCors from "@fastify/cors";
import fastifyRateLimit from "@fastify/rate-limit";
import { PrismaClient } from "@prisma/client";
import { Redis } from "ioredis";
import { ZodError } from "zod";

import { loadEnv } from "./config/env";
import { createContainer } from "./container";
import { authenticate } from "../adapters/http/middleware/authenticate";
import { authRoutes } from "../adapters/http/routes/auth.routes";
import { healthRoutes } from "../adapters/http/routes/health.routes";
import { DomainError } from "../domain/errors/DomainError";

export async function buildServer() {
  const env = loadEnv();

  const fastify = Fastify({
    logger: {
      level: env.NODE_ENV === "test" ? "silent" : "info",
      transport:
        env.NODE_ENV === "development"
          ? { target: "pino-pretty", options: { colorize: true } }
          : undefined,
    },
  });

  // --- Plugins ---
  await fastify.register(fastifyCors, { origin: true, credentials: true });
  await fastify.register(fastifyJwt, { secret: env.JWT_SECRET });
  await fastify.register(fastifyRateLimit, {
    max: 100,
    timeWindow: "1 minute",
    redis: new Redis(env.REDIS_URL),
  });

  // --- Database & Redis ---
  const prisma = new PrismaClient();
  const redis = new Redis(env.REDIS_URL);

  // --- DI Container ---
  const container = createContainer(fastify, prisma, redis);

  // --- Auth middleware (all routes) ---
  fastify.addHook("onRequest", authenticate);

  // --- Global error handler ---
  fastify.setErrorHandler((error, _request, reply) => {
    if (error instanceof DomainError) {
      return reply.status(error.statusCode).send({
        error: { code: error.code, message: error.message },
      });
    }
    if (error instanceof ZodError) {
      return reply.status(422).send({
        error: {
          code: "VALIDATION_ERROR",
          message: "Validation failed",
          details: error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        },
      });
    }
    // Rate limit errors
    const statusCode = (error as any).statusCode;
    if (statusCode === 429) {
      return reply.status(429).send({
        error: { code: "RATE_LIMIT_EXCEEDED", message: (error as Error).message },
      });
    }

    fastify.log.error(error);
    return reply.status(500).send({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
  });

  // --- Routes ---
  await fastify.register(healthRoutes(prisma, redis), { prefix: "/health" });
  await fastify.register(
    authRoutes({
      registerUseCase: container.registerUseCase,
      loginUseCase: container.loginUseCase,
      refreshTokenUseCase: container.refreshTokenUseCase,
      logoutUseCase: container.logoutUseCase,
    }),
    { prefix: "/api/v1/auth" }
  );

  // --- Graceful shutdown ---
  fastify.addHook("onClose", async () => {
    await prisma.$disconnect();
    redis.disconnect();
  });

  return { fastify, env, prisma, redis };
}
