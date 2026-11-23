import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import {
  Code,
  DossierStatusInput,
  GrantInput,
  UserBlockInput,
  UserPasswordInput,
  PayoutInput,
  ShippingRatesInput,
  type ShippingRate,
  Uuid,
  type AdminClaim,
  type AdminDashboard,
  type AdminDossier,
  type AdminMember,
  type AdminPayout,
  type AdminUser,
  type AdminUserDetail,
  type AdminLead,
  type AdminLeadDetail,
  type Result,
  type User,
} from "@mamanona/shared";
import type { z } from "zod";
import { AdminOnly, CurrentUser, OwnerOnly } from "../../common/guards";
import { sendDataImage, Zod } from "../../common/http";
import { AdminService } from "./admin.service";

const Id = new Zod(Uuid);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (v?: string): v is string => !!v && DAY_RE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

@Controller("admin")
@UseGuards(AdminOnly)
export class AdminController {
  constructor(@Inject(AdminService) private readonly admin: AdminService) {}

  @Get("dashboard")
  /** Période du `du` au `au` inclus (AAAA-MM-JJ). Sans `du` : depuis le début. Sans rien : les 30 derniers jours. */
  dashboard(@Query("du") du?: string, @Query("au") au?: string, @Query("days") days?: string): Promise<AdminDashboard> {
    const day = 86_400_000;
    const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z").getTime();
    const end = isDay(au) ? Date.parse(`${au}T00:00:00Z`) + day : today + day;
    let start: number;
    if (isDay(du)) start = Date.parse(`${du}T00:00:00Z`);
    else if (du === "" || days === "0") start = Date.parse("2000-01-01T00:00:00Z");
    else start = end - (Number(days) > 0 && Number(days) <= 3660 ? Number(days) : 30) * day;
    if (start >= end) start = end - day;
    return this.admin.dashboard(new Date(start).toISOString(), new Date(end).toISOString());
  }

  @Get("counts")
  counts(@Query("depuis") since?: string): Promise<{ toPrepare: number; toValidate: number; newUsers: number }> {
    return this.admin.counts(since);
  }

  @Get("claims")
  claims(@Query("jours") days?: string): Promise<AdminClaim[]> {
    // « jours=90 » : l'onglet Virements montre aussi l'historique des paiements confirmés.
    return this.admin.claims(days === "90" ? 90 : 7);
  }

  /**
   * Capture d'un virement. Servie à part (et jamais gardée en cache) pour que la liste des virements
   * reste légère : avant, chaque capture était recopiée en entier dans la page.
   */
  @Get("receipts/:id")
  async receipt(@Param("id", Id) id: string, @Res() res: Response) {
    return sendDataImage(res, await this.admin.receipt(id), "private, no-store");
  }

  @Get("dossiers")
  dossiers(): Promise<AdminDossier[]> {
    return this.admin.dossiers();
  }

  @Get("shipping")
  shipping(): Promise<ShippingRate[]> {
    return this.admin.shippingRates();
  }

  @Put("shipping")
  async saveShipping(@Body(new Zod(ShippingRatesInput)) v: z.infer<typeof ShippingRatesInput>): Promise<Result> {
    await this.admin.saveShippingRates(v.rates, v.other);
    return { ok: true };
  }

  @Put("dossiers/:code/status")
  async status(@Param("code", new Zod(Code)) code: string, @Body(new Zod(DossierStatusInput)) v: z.infer<typeof DossierStatusInput>): Promise<Result> {
    await this.admin.setDossierStatus(code, v.status);
    return { ok: true };
  }

  @Get("users")
  users(): Promise<AdminUser[]> {
    return this.admin.users();
  }

  @Get("leads")
  leads(): Promise<AdminLead[]> {
    return this.admin.leads();
  }

  @Get("leads/:id")
  lead(@Param("id", Id) id: string): Promise<AdminLeadDetail | null> {
    return this.admin.lead(id);
  }

  @Get("users/:id")
  user(@Param("id", Id) id: string): Promise<AdminUserDetail | null> {
    return this.admin.user(id);
  }

  @Delete("users/:id")
  async deleteUser(@Param("id", Id) id: string, @CurrentUser() actor: User, @Query("force") force?: string): Promise<Result> {
    const r = await this.admin.deleteUser(id, actor.id, force === "1");
    return r === "ok" ? { ok: true } : { ok: false, reason: r };
  }

  /** Supprime toutes les listes d'un compte ; le compte reste. */
  @Delete("users/:id/dossiers")
  async deleteUserLists(@Param("id", Id) id: string): Promise<Result<{ count: number }>> {
    const r = await this.admin.deleteUserLists(id);
    return r === "missing" ? { ok: false, reason: "missing" } : { ok: true, count: r };
  }

  @Put("users/:id/blocked")
  async block(@Param("id", Id) id: string, @CurrentUser() actor: User, @Body(new Zod(UserBlockInput)) v: z.infer<typeof UserBlockInput>): Promise<Result> {
    const r = await this.admin.setBlocked(id, v.blocked, actor.id);
    return r === "ok" ? { ok: true } : { ok: false, reason: r };
  }

  @Put("users/:id/password")
  async password(@Param("id", Id) id: string, @CurrentUser() actor: User, @Body(new Zod(UserPasswordInput)) v: z.infer<typeof UserPasswordInput>): Promise<Result> {
    const r = await this.admin.setPassword(id, v.password, actor.id);
    return r === "ok" ? { ok: true } : { ok: false, reason: r };
  }

  // ——— Versements aux partenaires ———

  @Get("payouts")
  payouts(): Promise<AdminPayout[]> {
    return this.admin.payouts();
  }

  @Post("payouts")
  @HttpCode(200)
  async addPayout(@Body(new Zod(PayoutInput)) v: z.infer<typeof PayoutInput>, @CurrentUser() actor: User): Promise<Result> {
    return (await this.admin.addPayout(v.userId, v.kind, v.amount, v.note, actor.id)) ? { ok: true } : { ok: false, reason: "missing" };
  }

  @Delete("payouts/:id")
  async deletePayout(@Param("id", Id) id: string): Promise<Result> {
    await this.admin.deletePayout(id);
    return { ok: true };
  }

  // ——— Rôles (propriétaire seulement pour modifier) ———

  @Get("members")
  members(): Promise<AdminMember[]> {
    return this.admin.members();
  }

  @Post("members")
  @HttpCode(200)
  @UseGuards(OwnerOnly)
  async grant(@Body(new Zod(GrantInput)) v: z.infer<typeof GrantInput>): Promise<Result> {
    const r = await this.admin.grant(v.email);
    return r === "ok" ? { ok: true } : { ok: false, reason: r };
  }

  @Delete("members/:id")
  @UseGuards(OwnerOnly)
  async revoke(@Param("id", Id) id: string): Promise<Result> {
    await this.admin.revoke(id);
    return { ok: true };
  }
}
