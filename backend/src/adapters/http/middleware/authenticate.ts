import { FastifyRequest, FastifyReply } from "fastify";
import { UserRole } from "../../../domain/entities/User";

export interface AuthUser {
  sub: string;
  role: UserRole;
  email: string;
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: AuthUser;
    user: AuthUser;
  }
}

declare module "fastify" {
  interface FastifyContextConfig {
    public?: boolean;
  }
}

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  if (request.routeOptions.config?.public) {
    return;
  }

  try {
    await request.jwtVerify();
  } catch (err: any) {
    if (err.code === "FST_JWT_NO_AUTHORIZATION_IN_HEADER") {
      return reply.status(401).send({
        error: { code: "MISSING_TOKEN", message: "Missing token" },
      });
    }
    if (err.code === "FST_JWT_AUTHORIZATION_TOKEN_EXPIRED") {
      return reply.status(401).send({
        error: { code: "TOKEN_EXPIRED", message: "Token expired" },
      });
    }
    return reply.status(401).send({
      error: { code: "INVALID_TOKEN", message: "Invalid token" },
    });
  }
}

export function requireRole(roles: UserRole[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return reply.status(403).send({
        error: { code: "FORBIDDEN", message: "Insufficient permissions" },
      });
    }
  };
}
