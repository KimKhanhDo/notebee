import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import { jsonSchemaTransform } from "fastify-type-provider-zod";
import { signInScript } from "./signInScript.ts";

export function addApiDocs(app: FastifyInstance, googleClientId: string): void {
  app.register(fastifySwagger, {
    openapi: { openapi: "3.1.0", info: { title: "Notebee API", version: "0.1.0" } },
    transform: jsonSchemaTransform,
  });
  app.register(fastifySwaggerUi, {
    routePrefix: "/docs",
    theme: { js: [{ filename: "sign-in.js", content: signInScript(googleClientId) }] },
  });
}
