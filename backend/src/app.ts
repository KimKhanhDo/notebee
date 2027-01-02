import fastifyCookie from "@fastify/cookie";
import Fastify, { errorCodes } from "fastify";
import type { FastifyInstance } from "fastify";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";
import type { DataSource } from "typeorm";
import { addApiDocs } from "./apiDocs.ts";
import { answerNotFound, errorHandler } from "./errors.ts";
import { addAccountRoutes } from "./features/account/accountRoutes.ts";
import type { GoogleClient } from "./features/account/google.ts";
import { addHealthRoute } from "./health.ts";
import { createLog } from "./logging.ts";
import type { LogStream } from "./logging.ts";

const FORM = "application/x-www-form-urlencoded";

type Options = { database: DataSource; google: GoogleClient; apiDocs?: boolean; logStream?: LogStream };

export function buildApp({ database, google, apiDocs = false, logStream = process.stdout }: Options): FastifyInstance {
  const log = createLog(logStream);
  const answerError = errorHandler(log);
  const app = Fastify({
    // Fastify answers an unreadable or too long address here, where the error handler and hooks do not run.
    frameworkErrors: (error, request, reply) => {
      void answerError(error, request, reply);
      log.request(request, reply);
    },
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(answerError);
  app.setNotFoundHandler(answerNotFound);
  app.addHook("onResponse", async (request, reply) => log.request(request, reply));
  // axios sends a POST without a body as an empty form.
  app.addContentTypeParser(FORM, { parseAs: "string" }, (_request, body, done) => {
    done(body === "" ? null : new errorCodes.FST_ERR_CTP_INVALID_MEDIA_TYPE(FORM));
  });
  app.register(fastifyCookie);
  if (apiDocs) addApiDocs(app, google.clientId);
  // In a plugin of their own after the docs, which only list the routes added after them.
  app.register(async (routes) => {
    addHealthRoute(routes, database);
    addAccountRoutes(routes, database, google);
  });

  return app;
}
