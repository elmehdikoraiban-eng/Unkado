import { Body, Controller, Delete, HttpCode, Inject, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import { ClaimInput, ReceiptInput, RejectInput, Uuid, type Result, type User } from "@mamanona/shared";
import type { z } from "zod";
import { Domain } from "../../common/domain";
import { AdminOnly, CurrentUser, SignedIn } from "../../common/guards";
import { Zod } from "../../common/http";
import { PaiementsService } from "./paiements.service";

const Id = new Zod(Uuid);

@Controller("paiements")
export class PaiementsController {
  constructor(
    @Inject(PaiementsService) private readonly paiements: PaiementsService,
    @Inject(Domain) private readonly domain: Domain,
  ) {}

  @Post("claims")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async claim(@CurrentUser() user: User, @Body(new Zod(ClaimInput)) v: z.infer<typeof ClaimInput>, @Req() req: Request): Promise<Result> {
    if ((await this.domain.accessState(req, v.code, user.id)) !== "open") return { ok: false, reason: "locked" };
    return this.paiements.claim(v.code, v.itemId, user.id);
  }

  @Put("claims/:itemId/receipt")
  @UseGuards(SignedIn)
  async receipt(@Param("itemId", Id) itemId: string, @CurrentUser() user: User, @Body(new Zod(ReceiptInput)) v: z.infer<typeof ReceiptInput>): Promise<Result> {
    return (await this.paiements.attachReceipt(itemId, user.id, v.receipt)) ? { ok: true } : { ok: false, reason: "error" };
  }

  @Delete("claims/:itemId")
  @UseGuards(SignedIn)
  async cancel(@Param("itemId", Id) itemId: string, @CurrentUser() user: User): Promise<Result> {
    return (await this.paiements.cancel(itemId, user.id)) ? { ok: true } : { ok: false, reason: "locked" };
  }

  // ——— Admin ———

  @Post("admin/:claimId/confirm")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async confirm(@Param("claimId", Id) id: string): Promise<Result> {
    await this.paiements.confirm(id);
    return { ok: true };
  }

  @Post("admin/:claimId/reject")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async reject(@Param("claimId", Id) id: string, @Body(new Zod(RejectInput)) v: z.infer<typeof RejectInput>): Promise<Result> {
    await this.paiements.reject(id, v.note);
    return { ok: true };
  }

  @Post("admin/:claimId/release")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async release(@Param("claimId", Id) id: string): Promise<Result> {
    await this.paiements.release(id);
    return { ok: true };
  }
}
