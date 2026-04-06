import { PrismaClient } from "@prisma/client";
import { Redis } from "ioredis";
import type { FastifyInstance } from "fastify";

import { PrismaUserRepository } from "../../adapters/persistence/PrismaUserRepository";
import { BcryptHasherAdapter } from "../../adapters/security/BcryptHasherAdapter";
import { JwtTokenService } from "../../adapters/security/JwtTokenService";

import { RegisterUseCase } from "../../application/use-cases/auth/RegisterUseCase";
import { LoginUseCase } from "../../application/use-cases/auth/LoginUseCase";
import { RefreshTokenUseCase } from "../../application/use-cases/auth/RefreshTokenUseCase";
import { LogoutUseCase } from "../../application/use-cases/auth/LogoutUseCase";

export interface Container {
  prisma: PrismaClient;
  redis: Redis;
  registerUseCase: RegisterUseCase;
  loginUseCase: LoginUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  logoutUseCase: LogoutUseCase;
}

export function createContainer(
  fastify: FastifyInstance,
  prisma: PrismaClient,
  redis: Redis
): Container {
  // Adapters
  const userRepo = new PrismaUserRepository(prisma);
  const hasher = new BcryptHasherAdapter();
  const tokenService = new JwtTokenService(fastify, redis);

  // Use cases
  const registerUseCase = new RegisterUseCase(userRepo, hasher);
  const loginUseCase = new LoginUseCase(userRepo, hasher, tokenService);
  const refreshTokenUseCase = new RefreshTokenUseCase(userRepo, tokenService);
  const logoutUseCase = new LogoutUseCase(tokenService);

  return {
    prisma,
    redis,
    registerUseCase,
    loginUseCase,
    refreshTokenUseCase,
    logoutUseCase,
  };
}
