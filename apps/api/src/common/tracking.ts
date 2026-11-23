import { Inject, Injectable } from "@nestjs/common";
import type { Request } from "express";
import type { TrackInput, TrackSource } from "@mamanona/shared";
import type { z } from "zod";
import { SQL, type Sql } from "./db";
import { readCookie } from "./http";

/** Cookie posé par le site (layouts/Base.astro) : un identifiant au hasard par navigateur. */
export const VISITOR_COOKIE = "un_vid";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|vercel-/i;

export const visitorId = (req: Request) => {
  const v = readCookie(req, VISITOR_COOKIE);
  return v && UUID_RE.test(v) ? v.toLowerCase() : null;
};

/** Garde seulement les champs remplis (la fiche admin reste lisible). */
const clean = (src: TrackSource | undefined): TrackSource | null => {
  if (!src) return null;
  const out = Object.fromEntries(Object.entries(src).filter(([, v]) => v !== undefined && v !== "" && v !== false));
  return Object.keys(out).length ? (out as TrackSource) : null;
};

/**
 * Suivi des visites : chaque page vue et chaque clic, par navigateur, relié au compte dès qu'il est connu.
 * La source (pub, réseau, site précédent) de la toute première visite est gardée sur le compte à l'inscription.
 */
@Injectable()
export class Tracking {
  constructor(@Inject(SQL) private readonly sql: Sql) {}

  async record(req: Request, input: z.infer<typeof TrackInput>, userId: string | null) {
    if (BOT_RE.test(req.headers["user-agent"] ?? "")) return;
    const vid = input.v.toLowerCase();
    const src = clean(input.src);
    const json = src ? JSON.stringify(src) : null;
    // Première visite : la source est gardée ; ensuite, seulement le compte (s'il manquait) et l'heure.
    await this.sql`insert into mn_visitors (id, user_id, source) values (${vid}, ${userId}, ${json}::jsonb)
      on conflict (id) do update set last_seen = now(), user_id = coalesce(mn_visitors.user_id, excluded.user_id)`;
    const e = input.e;
    await this.sql`insert into mn_track_events (visitor_id, user_id, kind, path, label, href, source)
      select ${vid}, ${userId}, k, p, l, h, case when k = 'view' and i = 1 then ${json}::jsonb end
      from unnest(${e.map((x) => x.k)}::text[], ${e.map((x) => x.p)}::text[], ${e.map((x) => x.l ?? null)}::text[], ${e.map((x) => x.h ?? null)}::text[])
        with ordinality as t(k, p, l, h, i)`;
  }

  /** E-mail tapé à la première étape de la création de compte : gardé même si la personne s'arrête là. */
  async lead(req: Request, email: string) {
    const vid = visitorId(req);
    if (!vid || BOT_RE.test(req.headers["user-agent"] ?? "")) return;
    await this.sql`insert into mn_visitors (id, lead_email, lead_at) values (${vid}, ${email}, now())
      on conflict (id) do update set lead_email = excluded.lead_email, lead_at = now(), last_seen = now()`;
  }

  /**
   * Relie ce navigateur au compte (inscription ou connexion) et lui rend ce qu'il a fait avant.
   * À l'inscription, la source de la première visite devient celle du compte.
   */
  async link(req: Request, userId: string, signup: boolean) {
    const vid = visitorId(req);
    if (!vid) return;
    await this.sql`update mn_visitors set user_id = ${userId} where id = ${vid} and user_id is null`;
    await this.sql`update mn_track_events set user_id = ${userId} where visitor_id = ${vid} and user_id is null`;
    if (signup) await this.sql`update mn_users set source = (select coalesce(source, '{}'::jsonb) from mn_visitors where id = ${vid}) where id = ${userId} and source is null`;
  }
}
