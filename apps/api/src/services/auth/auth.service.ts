import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { normalizeEmail, normalizePhone, type User } from "@mamanona/shared";
import { SQL, type Sql } from "../../common/db";
import { avatarUrl, hashToken, newToken, USER_COLS } from "../../common/session";

/** Comptes : nom, email, téléphone et mot de passe. Seul service qui écrit dans mn_users et mn_sessions. */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

function checkPassword(password: string, stored: string): boolean {
  const [salt, h] = stored.split(":");
  if (!salt || !h) return false;
  const got = scryptSync(password, salt, 32);
  const want = Buffer.from(h, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export type LoginResult = { ok: true; user: User; token: string } | { ok: false; reason: "wrong" | "locked" | "blocked" };

const MAX_FAILS = 5;

@Injectable()
export class AuthService {
  constructor(@Inject(SQL) private readonly sql: Sql) {}

  /** Ouvre une session et renvoie le jeton à mettre dans le cookie. */
  async openSession(userId: string): Promise<string> {
    const token = newToken();
    await this.sql`insert into mn_sessions (token_hash, user_id) values (${hashToken(token)}, ${userId})`;
    return token;
  }

  async closeSession(token: string) {
    await this.sql`delete from mn_sessions where token_hash = ${hashToken(token)}`;
  }

  /** Un compte avec mot de passe existe pour cet e-mail (déjà normalisé). */
  async hasAccount(email: string): Promise<boolean> {
    const rows = await this.sql`select 1 from mn_users where lower(email) = ${email} and password_hash is not null limit 1`;
    return rows.length > 0;
  }

  /** Email ou téléphone déjà pris par un autre compte. */
  async taken(v: { email: string; phone: string }, exceptUserId?: string): Promise<"email" | "phone" | null> {
    const rows = await this.sql<{ id: string; email: string | null; phone: string | null }>`
      select id, lower(email) as email, phone from mn_users
      where lower(email) = ${v.email} or (phone = ${v.phone} and password_hash is not null)`;
    const others = rows.filter((r) => r.id !== exceptUserId);
    if (others.some((r) => r.email === v.email)) return "email";
    if (others.some((r) => r.phone === v.phone)) return "phone";
    return null;
  }

  async create(input: { name: string; role: string; email: string; phone: string; password: string }): Promise<{ user: User; token: string }> {
    const rows = await this.sql.query<User>(
      `insert into mn_users (token_hash, name, role, email, phone, password_hash) values ($1, $2, $3, $4, $5, $6) returning ${USER_COLS}`,
      [hashToken(newToken()), input.name, input.role, input.email, input.phone, hashPassword(input.password)],
    );
    return { user: rows[0], token: await this.openSession(rows[0].id) };
  }

  /**
   * Change le nom, l'email, le téléphone et, si donné, le mot de passe. Un nouveau mot de passe ferme
   * toutes les autres sessions du compte (seule celle qui fait le changement reste ouverte).
   */
  async update(userId: string, v: { name: string; email: string; phone: string; password: string | null }, keepToken: string | null = null) {
    if (v.password) {
      await this.sql`update mn_users set name = ${v.name}, email = ${v.email}, phone = ${v.phone},
        password_hash = ${hashPassword(v.password)}, pin_fails = 0, locked_until = null, token_hash = ${hashToken(newToken())} where id = ${userId}`;
      await this.sql`delete from mn_sessions where user_id = ${userId} and token_hash <> ${keepToken ? hashToken(keepToken) : ""}`;
    } else {
      await this.sql`update mn_users set name = ${v.name}, email = ${v.email}, phone = ${v.phone} where id = ${userId}`;
    }
  }

  /**
   * Mot de passe oublié : prépare un lien (jeton aléatoire, 30 minutes) pour le compte de cet e-mail.
   * null si aucun compte avec mot de passe, compte bloqué, ou déjà 3 demandes dans l'heure (pour ne pas inonder une boîte).
   */
  async startReset(email: string): Promise<{ token: string; name: string; email: string; userId: string } | { limit: true; email: string; userId: string } | null> {
    const u = (await this.sql<{ id: string; name: string; email: string }>`
      select id, name, email from mn_users where lower(email) = ${email} and password_hash is not null and blocked_at is null limit 1`)[0];
    if (!u) return null;
    const recent = (await this.sql<{ n: number }>`
      select count(*)::int as n from mn_password_resets where user_id = ${u.id} and created_at > now() - interval '1 hour'`)[0]?.n ?? 0;
    if (recent >= 3) return { limit: true, email: u.email, userId: u.id };
    const token = newToken();
    await this.sql`insert into mn_password_resets (token_hash, user_id, expires_at) values (${hashToken(token)}, ${u.id}, now() + interval '30 minutes')`;
    await this.sql`delete from mn_password_resets where created_at < now() - interval '2 days'`;
    return { token, name: u.name, email: u.email, userId: u.id };
  }

  /** Trace d'un e-mail envoyé (ou non) par le site, pour Admin → E-mails. On garde 180 jours. */
  async logMail(kind: string, to: string, userId: string | null, status: "sent" | "failed" | "limit", error: string | null): Promise<void> {
    await this.sql`insert into mn_mail_log (kind, to_email, user_id, status, error) values (${kind}, ${to}, ${userId}, ${status}, ${error})`;
    await this.sql`delete from mn_mail_log where created_at < now() - interval '180 days'`;
  }

  /** Lien encore valable (pas expiré, pas déjà utilisé) ? */
  async resetValid(token: string): Promise<boolean> {
    const rows = await this.sql`select 1 from mn_password_resets where token_hash = ${hashToken(token)} and used_at is null and expires_at > now()`;
    return rows.length > 0;
  }

  /**
   * Nouveau mot de passe depuis le lien : le lien ne sert qu'une fois, toutes les sessions du compte sont fermées,
   * les blocages de connexion sont effacés, puis une nouvelle session est ouverte (la personne est connectée).
   */
  async finishReset(token: string, password: string): Promise<string | null> {
    const rows = await this.sql<{ user_id: string }>`update mn_password_resets set used_at = now()
      where token_hash = ${hashToken(token)} and used_at is null and expires_at > now() returning user_id`;
    const userId = rows[0]?.user_id;
    if (!userId) return null;
    await this.sql`update mn_users set password_hash = ${hashPassword(password)}, pin_fails = 0, locked_until = null, token_hash = ${hashToken(newToken())} where id = ${userId}`;
    await this.sql`delete from mn_sessions where user_id = ${userId}`;
    await this.sql`delete from mn_login_fails where user_id = ${userId}`;
    await this.sql`update mn_password_resets set used_at = now() where user_id = ${userId} and used_at is null`;
    return this.openSession(userId);
  }

  /** Vérifie le mot de passe actuel du compte connecté, avec le même blocage qu'à la connexion. */
  async checkCurrent(userId: string, password: string): Promise<"ok" | "wrong" | "locked"> {
    const rows = await this.sql<{ password_hash: string | null; pin_fails: number; locked: boolean }>`
      select password_hash, pin_fails, coalesce(locked_until > now(), false) as locked from mn_users where id = ${userId}`;
    const u = rows[0];
    if (!u?.password_hash) return "wrong";
    if (u.locked) return "locked";
    if (password && checkPassword(password, u.password_hash)) {
      if (u.pin_fails) await this.sql`update mn_users set pin_fails = 0 where id = ${userId}`;
      return "ok";
    }
    const fails = u.pin_fails + 1;
    const lock = fails >= MAX_FAILS;
    await this.sql`update mn_users set pin_fails = ${lock ? 0 : fails},
      locked_until = case when ${lock} then now() + interval '15 minutes' else locked_until end where id = ${userId}`;
    return lock ? "locked" : "wrong";
  }

  /**
   * Connexion avec l'email ou le téléphone. Les essais ratés sont comptés par compte ET par adresse IP :
   * après 5 essais ratés depuis la même adresse, cette adresse attend 15 minutes pour ce compte.
   * Quelqu'un qui essaie au hasard ne bloque donc que lui-même, jamais la vraie personne (audit AUD-01).
   */
  async login(identifier: string, password: string, ip = ""): Promise<LoginResult> {
    const id = identifier.trim();
    const [col, value] = id.includes("@") ? ["lower(email)", normalizeEmail(id)] : ["phone", normalizePhone(id)];
    const rows = await this.sql.query<User & { password_hash: string; blocked: boolean }>(
      `select ${USER_COLS}, password_hash, (blocked_at is not null) as blocked
       from mn_users where ${col} = $1 and password_hash is not null`,
      [value],
    );
    const u = rows[0];
    if (!u) return { ok: false, reason: "wrong" };
    const key = createHash("sha256").update(`${u.id}|${ip}`).digest("hex");
    const fail = (await this.sql<{ fails: number; locked: boolean }>`
      select fails, coalesce(locked_until > now(), false) as locked from mn_login_fails where key = ${key}`)[0];
    if (fail?.locked) return { ok: false, reason: "locked" };
    // Bloqué par l'admin : refusé seulement avec le bon mot de passe, pour ne rien dire à qui essaie au hasard.
    if (u.blocked && checkPassword(password, u.password_hash)) return { ok: false, reason: "blocked" };
    if (!checkPassword(password, u.password_hash)) {
      const fails = (fail?.fails ?? 0) + 1;
      const lock = fails >= MAX_FAILS;
      await this.sql`insert into mn_login_fails (key, user_id, fails, locked_until) values (${key}, ${u.id}, ${lock ? 0 : fails}, ${lock ? new Date(Date.now() + 15 * 60_000) : null})
        on conflict (key) do update set fails = excluded.fails, locked_until = excluded.locked_until, updated_at = now()`;
      return { ok: false, reason: lock ? "locked" : "wrong" };
    }
    if (fail) await this.sql`delete from mn_login_fails where key = ${key}`;
    // Un peu de ménage : les essais de plus d'un jour ne servent plus.
    await this.sql`delete from mn_login_fails where updated_at < now() - interval '1 day'`;
    const { password_hash: _h, blocked: _b, ...user } = u;
    return { ok: true, user, token: await this.openSession(u.id) };
  }

  /** Dernière liste de la personne (créée par elle ou où elle a offert), pour le lien « Mes dossiers ». */
  /** Espaces partenaires ouverts par ce compte (boutique, même en attente ; affiliation), pour le menu du compte. */
  async partnerFlags(userId: string): Promise<{ partner: boolean; affiliate: boolean }> {
    const rows = await this.sql<{ partner: boolean; affiliate: boolean }>`select
      exists (select 1 from mn_suppliers where user_id = ${userId} and status <> 'refused') as partner,
      exists (select 1 from mn_affiliates where user_id = ${userId} and status <> 'refused') as affiliate`;
    return rows[0] ?? { partner: false, affiliate: false };
  }

  async latestDossier(userId: string): Promise<string | null> {
    const rows = await this.sql<{ code: string }>`select d.code from mn_dossiers d
      where d.owner_id = ${userId}
         or exists (select 1 from mn_dossier_items i join mn_claims c on c.item_id = i.id where i.dossier_id = d.id and c.user_id = ${userId})
      order by d.created_at desc limit 1`;
    return rows[0]?.code ?? null;
  }

  async setAvatar(userId: string, data: string | null): Promise<string | null> {
    const v = data ? Date.now().toString(36) : null;
    await this.sql`update mn_users set avatar = ${data}, avatar_v = ${v} where id = ${userId}`;
    return avatarUrl(userId, v);
  }

  async avatar(userId: string): Promise<string | null> {
    const rows = await this.sql<{ avatar: string | null }>`select avatar from mn_users where id = ${userId}`;
    return rows[0]?.avatar ?? null;
  }
}
