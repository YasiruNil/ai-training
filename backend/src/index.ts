import { buildServer } from "./infrastructure/server";

async function main() {
  const { fastify, env } = await buildServer();

  try {
    await fastify.listen({ port: env.PORT, host: env.HOST });
    fastify.log.info(`Server running on http://${env.HOST}:${env.PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

main();
