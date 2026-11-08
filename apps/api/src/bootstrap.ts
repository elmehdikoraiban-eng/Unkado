import "reflect-metadata";
import type { IncomingMessage, ServerResponse } from "node:http";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";

/** Réglages communs à chaque service : préfixe /api, taille des envois (reçus en photo), pas d'en-tête « x-powered-by ». */
export async function createApp(module: unknown): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(module as never, {
    bodyParser: false,
    logger: ["error", "warn"],
  });
  app.setGlobalPrefix("api");
  app.useBodyParser("json", { limit: "2mb" });
  app.disable("x-powered-by");
  app.set("trust proxy", true);
  await app.init();
  return app;
}

type Handler = (req: IncomingMessage, res: ServerResponse) => void;

/**
 * Fonction Vercel d'un service. L'application démarre au premier appel puis reste en mémoire
 * tant que la fonction est chaude : les appels suivants ne paient pas le démarrage.
 */
export function vercelHandler(module: unknown): Handler {
  let ready: Promise<Handler> | null = null;
  return async (req, res) => {
    ready ??= createApp(module)
      .then((app) => app.getHttpAdapter().getInstance() as Handler)
      .catch((e) => {
        ready = null;
        throw e;
      });
    (await ready)(req, res);
  };
}
