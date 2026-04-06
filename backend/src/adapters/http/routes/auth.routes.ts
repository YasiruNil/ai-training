import { FastifyInstance } from "fastify";
import { RegisterSchema, LoginSchema, RefreshSchema, LogoutSchema } from "../schemas/auth.schemas";
import { RegisterUseCase } from "../../../application/use-cases/auth/RegisterUseCase";
import { LoginUseCase } from "../../../application/use-cases/auth/LoginUseCase";
import { RefreshTokenUseCase } from "../../../application/use-cases/auth/RefreshTokenUseCase";
import { LogoutUseCase } from "../../../application/use-cases/auth/LogoutUseCase";

interface AuthRouteDeps {
  registerUseCase: RegisterUseCase;
  loginUseCase: LoginUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  logoutUseCase: LogoutUseCase;
}

export function authRoutes(deps: AuthRouteDeps) {
  return async (fastify: FastifyInstance) => {
    // POST /auth/register — public
    fastify.post(
      "/register",
      { config: { public: true } },
      async (request, reply) => {
        const body = RegisterSchema.parse(request.body);
        const result = await deps.registerUseCase.execute(body);
        return reply.status(201).send({ data: result });
      }
    );

    // POST /auth/login — public
    fastify.post(
      "/login",
      { config: { public: true } },
      async (request, reply) => {
        const body = LoginSchema.parse(request.body);
        const result = await deps.loginUseCase.execute(body);
        return reply.status(200).send({ data: result });
      }
    );

    // POST /auth/refresh — public (the access token is expired, that's the point)
    fastify.post(
      "/refresh",
      { config: { public: true } },
      async (request, reply) => {
        const body = RefreshSchema.parse(request.body);
        const result = await deps.refreshTokenUseCase.execute(body);
        return reply.status(200).send({ data: result });
      }
    );

    // POST /auth/logout — protected (needs valid access token)
    fastify.post("/logout", async (request, reply) => {
      const body = LogoutSchema.parse(request.body);
      await deps.logoutUseCase.execute(body);
      return reply.status(200).send({ data: { message: "Logged out successfully" } });
    });
  };
}
