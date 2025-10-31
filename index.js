import Fastify from "fastify";
import staticPlugin from "@fastify/static";
import fastifySocket from "fastify-socket.io";
import handleSocket from "./socket.js";
import path from "path";

let __dirname = path.resolve(path.dirname(""));

const fastify = Fastify({
  logger: true,
});

fastify.register(staticPlugin, {
  root: path.join(__dirname, "public"),
  prefix: "/public/", // optional: default '/'
  constraints: {}, // optional: default {}
});
fastify.register(fastifySocket);

fastify.get("/", async (request, reply) => {
  return reply.sendFile("index.html");
});
fastify.get("/client", async (request, reply) => {
  return reply.sendFile("client.html");
});
fastify.get("/host", async (request, reply) => {
  return reply.sendFile("host.html");
});

/**
 * Run the server!
 */
const start = async () => {
  try {
    await fastify.listen({ port: process.env.PORT || 3000, host: "0.0.0.0" });
    await handleSocket(fastify.io);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
start();
