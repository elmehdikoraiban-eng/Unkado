import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import { BatchInput, ListAddInput, BatchReceiptInput, CartReceiptInput, ClaimInput, ContributeInput, ReceiptInput, RejectInput, SelfAddInput, Uuid, type CartView, type PotContribution, type Result, type PurchaseEntry, type SelfOrder, type User } from "@mamanona/shared";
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
    return (await this.paiements.attachReceipt(itemId, user.id, v.receipt, v.note)) ? { ok: true } : { ok: false, reason: "error" };
  }

  @Post("batch")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async batch(@CurrentUser() user: User, @Body(new Zod(BatchInput)) v: z.infer<typeof BatchInput>): Promise<Result<{ reference: string }>> {
    return this.paiements.batch(v.code, user.id);
  }

  @Put("batch/receipt")
  @UseGuards(SignedIn)
  async batchReceipt(@CurrentUser() user: User, @Body(new Zod(BatchReceiptInput)) v: z.infer<typeof BatchReceiptInput>): Promise<Result> {
    return (await this.paiements.attachBatchReceipt(v.code, v.reference, user.id, v.receipt, v.note)) ? { ok: true } : { ok: false, reason: "error" };
  }

  @Delete("claims/:itemId")
  @UseGuards(SignedIn)
  async cancel(@Param("itemId", Id) itemId: string, @CurrentUser() user: User): Promise<Result> {
    return (await this.paiements.cancel(itemId, user.id)) ? { ok: true } : { ok: false, reason: "locked" };
  }

  // ——— « Acheter pour moi » et panier ———

  @Post("self")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async addSelf(@CurrentUser() user: User, @Body(new Zod(SelfAddInput)) v: z.infer<typeof SelfAddInput>): Promise<Result> {
    return this.paiements.addSelf(user.id, v.productId, v.lang ?? "fr");
  }

  /** Liste finalisée : la créatrice ajoute un article de La boutique à sa liste, payé avec le crédit de la cagnotte. */
  @Post("list")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async addToList(@CurrentUser() user: User, @Body(new Zod(ListAddInput)) v: z.infer<typeof ListAddInput>): Promise<Result> {
    return this.paiements.addToList(user.id, v.code, v.productId);
  }

  @Delete("self/:itemId/one")
  @UseGuards(SignedIn)
  async removeOneSelf(@Param("itemId", Id) itemId: string, @CurrentUser() user: User): Promise<Result> {
    return (await this.paiements.removeOneSelf(user.id, itemId)) ? { ok: true } : { ok: false, reason: "locked" };
  }

  @Get("cart")
  @UseGuards(SignedIn)
  cart(@CurrentUser() user: User): Promise<CartView> {
    return this.paiements.cart(user.id);
  }

  @Post("cart/batch")
  @HttpCode(200)
  @UseGuards(SignedIn)
  cartBatch(@CurrentUser() user: User): Promise<Result<{ reference: string; total: number; shipping: number; paid: boolean }>> {
    return this.paiements.cartBatch(user.id);
  }

  @Put("cart/receipt")
  @UseGuards(SignedIn)
  async cartReceipt(@CurrentUser() user: User, @Body(new Zod(CartReceiptInput)) v: z.infer<typeof CartReceiptInput>): Promise<Result> {
    return (await this.paiements.cartReceipt(user.id, v.reference, v.receipt, v.note)) ? { ok: true } : { ok: false, reason: "error" };
  }

  @Get("orders")
  @UseGuards(SignedIn)
  orders(@CurrentUser() user: User): Promise<SelfOrder[]> {
    return this.paiements.orders(user.id);
  }

  @Get("history")
  @UseGuards(SignedIn)
  history(@CurrentUser() user: User): Promise<PurchaseEntry[]> {
    return this.paiements.history(user.id);
  }

  // ——— Cagnotte ———

  @Post("contributions")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async contribute(@CurrentUser() user: User, @Body(new Zod(ContributeInput)) v: z.infer<typeof ContributeInput>, @Req() req: Request): Promise<Result<PotContribution>> {
    if ((await this.domain.accessState(req, v.code, user.id)) !== "open") return { ok: false, reason: "locked" };
    return this.paiements.contribute(v.code, user.id, v.amount);
  }

  @Put("contributions/:id/receipt")
  @UseGuards(SignedIn)
  async contributionReceipt(@Param("id", Id) id: string, @CurrentUser() user: User, @Body(new Zod(ReceiptInput)) v: z.infer<typeof ReceiptInput>): Promise<Result> {
    return (await this.paiements.contributionReceipt(id, user.id, v.receipt, v.note)) ? { ok: true } : { ok: false, reason: "error" };
  }

  @Delete("contributions/:id")
  @UseGuards(SignedIn)
  async cancelContribution(@Param("id", Id) id: string, @CurrentUser() user: User): Promise<Result> {
    return (await this.paiements.cancelContribution(id, user.id)) ? { ok: true } : { ok: false, reason: "locked" };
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

  @Post("admin/batch/:reference/confirm")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async confirmBatch(@Param("reference") reference: string): Promise<Result> {
    await this.paiements.confirmBatch(reference);
    return { ok: true };
  }

  @Post("admin/batch/:reference/reject")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async rejectBatch(@Param("reference") reference: string, @Body(new Zod(RejectInput)) v: z.infer<typeof RejectInput>): Promise<Result> {
    await this.paiements.rejectBatch(reference, v.note);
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
