import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put, UseGuards } from "@nestjs/common";
import { AffiliateJoinInput, AffiliateUpdateInput, Uuid, type AdminAffiliate, type AffiliateSpace, type Result, type User } from "@mamanona/shared";
import type { z } from "zod";
import { AdminOnly, CurrentUser, SignedIn } from "../../common/guards";
import { Zod } from "../../common/http";
import { AffiliationService } from "./affiliation.service";

/** Espace affiliation, et sa gestion par l'admin. */
@Controller("dossiers")
export class AffiliationController {
  constructor(@Inject(AffiliationService) private readonly affiliation: AffiliationService) {}

  @Get("affiliation")
  @UseGuards(SignedIn)
  space(@CurrentUser() user: User): Promise<AffiliateSpace> {
    return this.affiliation.space(user.id);
  }

  @Post("affiliation")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async join(@CurrentUser() user: User, @Body(new Zod(AffiliateJoinInput)) v: z.infer<typeof AffiliateJoinInput>): Promise<Result> {
    return (await this.affiliation.join(user.id, v.code, v.channel)) === "ok" ? { ok: true } : { ok: false, reason: "taken" };
  }

  @Get("admin/affilies")
  @UseGuards(AdminOnly)
  all(): Promise<AdminAffiliate[]> {
    return this.affiliation.all();
  }

  @Put("admin/affilies/:id")
  @UseGuards(AdminOnly)
  async update(@Param("id", new Zod(Uuid)) id: string, @Body(new Zod(AffiliateUpdateInput)) v: z.infer<typeof AffiliateUpdateInput>): Promise<Result> {
    return (await this.affiliation.update(id, v.active, v.rate, v.status)) ? { ok: true } : { ok: false, reason: "missing" };
  }
}
