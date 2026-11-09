import { BadRequestException, type PipeTransform } from "@nestjs/common";
import type { Request, Response } from "express";
import type { z } from "zod";

/** Vérifie le corps ou les paramètres avec un schéma zod partagé ; sinon 400 { ok: false, reason: "invalid", field }. */
export class Zod<S extends z.ZodType> implements PipeTransform<unknown, z.infer<S>> {
  constructor(private readonly schema: S) {}
  transform(value: unknown): z.infer<S> {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      throw new BadRequestException({ ok: false, reason: "invalid", field: typeof field === "string" ? field : undefined });
    }
    return parsed.data;
  }
}

const secure = () => process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "0";

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function setCookie(res: Response, name: string, value: string, maxAgeSeconds: number, httpOnly = true) {
  res.cookie(name, value, { httpOnly, sameSite: "lax", secure: secure(), path: "/", maxAge: maxAgeSeconds * 1000 });
}

export function clearCookie(res: Response, name: string) {
  res.clearCookie(name, { path: "/" });
}

/** Image gardée en base (« data:image/…;base64,… »), renvoyée comme un vrai fichier mis en cache. */
export function sendDataImage(res: Response, data: string | null, cacheControl = "public, max-age=31536000, immutable") {
  const m = data ? /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(data) : null;
  if (!m) return res.status(404).end();
  res.setHeader("content-type", m[1]);
  res.setHeader("cache-control", cacheControl);
  res.setHeader("x-content-type-options", "nosniff");
  return res.end(Buffer.from(m[2], "base64"));
}
