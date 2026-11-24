import { Inject, Injectable } from "@nestjs/common";
import type { AdminMail, AdminMessage, ContactInput } from "@mamanona/shared";
import type { z } from "zod";
import { SQL, type Sql } from "../../common/db";

/** Au plus 5 messages par heure pour une même adresse e-mail : assez pour une personne, trop peu pour un robot. */
const PER_HOUR = 5;

/** Messages de la page Contact : enregistrés ici, lus et traités dans Admin → Messages. */
@Injectable()
export class ContactService {
  constructor(@Inject(SQL) private readonly sql: Sql) {}

  async send(v: z.infer<typeof ContactInput>, userId: string | null): Promise<"ok" | "limit"> {
    const [{ n }] = await this.sql<{ n: number }>`select count(*)::int as n from mn_messages
      where lower(email) = lower(${v.email}) and created_at > now() - interval '1 hour'`;
    if (n >= PER_HOUR) return "limit";
    await this.sql`insert into mn_messages (user_id, name, email, phone, topic, message, lang)
      values (${userId}, ${v.name}, ${v.email}, ${v.phone || null}, ${v.topic}, ${v.message}, ${v.lang})`;
    return "ok";
  }

  list(): Promise<AdminMessage[]> {
    return this.sql<AdminMessage>`select id, user_id, name, email, phone, topic, message, lang, done, created_at
      from mn_messages order by done, created_at desc limit 300`;
  }

  /** E-mails envoyés par le site, les plus récents en haut. */
  sent(): Promise<AdminMail[]> {
    return this.sql<AdminMail>`select id, kind, to_email, user_id, status, error, created_at from mn_mail_log order by created_at desc limit 300`;
  }

  async unread(): Promise<number> {
    const [{ n }] = await this.sql<{ n: number }>`select count(*)::int as n from mn_messages where not done`;
    return n;
  }

  async setDone(id: string, done: boolean): Promise<void> {
    await this.sql`update mn_messages set done = ${done} where id = ${id}`;
  }

  async remove(id: string): Promise<void> {
    await this.sql`delete from mn_messages where id = ${id}`;
  }
}
