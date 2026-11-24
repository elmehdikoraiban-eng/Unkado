import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, UseGuards } from "@nestjs/common";
import { ContactInput, MessageDoneInput, Uuid, type AdminMail, type AdminMessage, type Result, type User } from "@mamanona/shared";
import type { z } from "zod";
import { AdminOnly, CurrentUser, Viewer } from "../../common/guards";
import { Zod } from "../../common/http";
import { ContactService } from "./contact.service";

const Id = new Zod(Uuid);

/** Page Contact : ouverte à tous ; la personne connectée est reliée à son compte. */
@Controller("contact")
export class ContactController {
  constructor(@Inject(ContactService) private readonly contact: ContactService) {}

  @Post()
  @HttpCode(200)
  @UseGuards(Viewer)
  async send(@Body(new Zod(ContactInput)) v: z.infer<typeof ContactInput>, @CurrentUser() user: User | null): Promise<Result> {
    // Champ caché rempli : c'est un robot. On répond « ok » sans rien garder.
    if (v.website) return { ok: true };
    const r = await this.contact.send(v, user?.id ?? null);
    return r === "ok" ? { ok: true } : { ok: false, reason: r };
  }
}

/** Admin → Messages. */
@Controller("admin/messages")
@UseGuards(AdminOnly)
export class AdminMessagesController {
  constructor(@Inject(ContactService) private readonly contact: ContactService) {}

  @Get()
  list(): Promise<AdminMessage[]> {
    return this.contact.list();
  }

  @Get("envoyes")
  sent(): Promise<AdminMail[]> {
    return this.contact.sent();
  }

  @Get("unread")
  async unread(): Promise<{ count: number }> {
    return { count: await this.contact.unread() };
  }

  @Put(":id/done")
  async done(@Param("id", Id) id: string, @Body(new Zod(MessageDoneInput)) v: z.infer<typeof MessageDoneInput>): Promise<Result> {
    await this.contact.setDone(id, v.done);
    return { ok: true };
  }

  @Delete(":id")
  async remove(@Param("id", Id) id: string): Promise<Result> {
    await this.contact.remove(id);
    return { ok: true };
  }
}
