import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { Request } from "express";
import type { User } from "@mamanona/shared";
import { readCookie } from "./http";
import { SQL, type Sql } from "./db";

/**
 * Lecture de la session, commune à tous les services. Le navigateur garde un jeton secret
 * (cookie httpOnly « mn_s ») ; la base ne garde que son empreinte. Seul le service auth en crée.
 */
export const SESSION_COOKIE = "mn_s";
export const SIGNED_IN_COOKIE = "mn_in";
export const TWO_YEARS = 60 * 60 * 24 * 365 * 2;
export const TOKEN_RE = /^[A-Za-z0-9_-]{32,64}$/;

/** Propriétaire : admin pour toujours, et seul à pouvoir donner ou retirer l'accès admin. */
export const OWNER_EMAILS = ["elmehdikoraiban@gmail.com"];
export const isOwnerEmail = (email: string | null | undefined) => !!email && OWNER_EMAILS.includes(email.trim().toLowerCase());

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const newToken = () => randomBytes(24).toString("base64url");

export const avatarUrl = (id: string, v: string | null) => (v ? `/api/auth/avatar/${id}?v=${v}` : null);

export const USER_COLS = `id, name, role, email, phone, (password_hash is not null) as "hasPassword",
  case when avatar_v is null then null else '/api/auth/avatar/' || id || '?v=' || avatar_v end as "avatarUrl"`;

export type RequestWithUser = Request & { user?: User | null };

@Injectable()
export class SessionReader {
  constructor(@Inject(SQL) private readonly sql: Sql) {}

  token(req: Request): string | null {
    const t = readCookie(req, SESSION_COOKIE);
    return t && TOKEN_RE.test(t) ? t : null;
  }

  /** Utilisateur connecté, lu une seule fois par requête. */
  async user(req: RequestWithUser): Promise<User | null> {
    if (req.user !== undefined) return req.user;
    const token = this.token(req);
    if (!token) return (req.user = null);
    const rows = await this.sql.query<User>(
      `select ${USER_COLS} from mn_users where (token_hash = $1 or id = (select user_id from mn_sessions where token_hash = $1)) and blocked_at is null`,
      [hashToken(token)],
    );
    return (req.user = rows[0] ?? null);
  }

  async isAdmin(user: User | null): Promise<boolean> {
    if (!user?.hasPassword) return false;
    if (isOwnerEmail(user.email)) return true;
    const rows = await this.sql`select 1 from mn_admins where user_id = ${user.id}`;
    return rows.length > 0;
  }

  isOwner(user: User | null): boolean {
    return !!user?.hasPassword && isOwnerEmail(user.email);
  }
}
