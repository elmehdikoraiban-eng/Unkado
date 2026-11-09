import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put, UseGuards } from "@nestjs/common";
import {
  PhotoInput,
  ProductId,
  SupplierApplyInput,
  SupplierProductInput,
  SupplierStatusInput,
  Uuid,
  type AdminSupplier,
  type Result,
  type SupplierSpace,
  type User,
} from "@mamanona/shared";
import { z } from "zod";
import { AdminOnly, CurrentUser, SignedIn } from "../../common/guards";
import { Zod } from "../../common/http";
import { CatalogueService } from "./catalogue.service";
import { FournisseurService } from "./fournisseur.service";

const StockInput = z.object({ stock: z.coerce.number().int().min(0).max(100000) });

/** Espace fournisseur (boutiques partenaires), et sa validation par l'admin. */
@Controller("catalogue")
export class FournisseurController {
  constructor(
    @Inject(FournisseurService) private readonly shops: FournisseurService,
    @Inject(CatalogueService) private readonly catalogue: CatalogueService,
  ) {}

  @Get("fournisseur")
  @UseGuards(SignedIn)
  space(@CurrentUser() user: User): Promise<SupplierSpace> {
    return this.shops.space(user.id);
  }

  @Post("fournisseur")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async apply(@CurrentUser() user: User, @Body(new Zod(SupplierApplyInput)) v: z.infer<typeof SupplierApplyInput>): Promise<Result> {
    await this.shops.apply(user.id, v);
    return { ok: true };
  }

  @Post("fournisseur/produits")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async add(@CurrentUser() user: User, @Body(new Zod(SupplierProductInput)) v: z.infer<typeof SupplierProductInput>): Promise<Result<{ id: string }>> {
    const id = await this.shops.addProduct(user.id, v);
    return id ? { ok: true, id } : { ok: false, reason: "pending" };
  }

  @Put("fournisseur/produits/:id/stock")
  @UseGuards(SignedIn)
  async stock(@CurrentUser() user: User, @Param("id", new Zod(ProductId)) id: string, @Body(new Zod(StockInput)) v: z.infer<typeof StockInput>): Promise<Result> {
    if (!(await this.shops.owns(user.id, id))) return { ok: false, reason: "forbidden" };
    await this.shops.setStock(user.id, id, v.stock);
    return { ok: true };
  }

  @Put("fournisseur/produits/:id/photo")
  @UseGuards(SignedIn)
  async photo(@CurrentUser() user: User, @Param("id", new Zod(ProductId)) id: string, @Body(new Zod(PhotoInput)) v: z.infer<typeof PhotoInput>): Promise<Result<{ url: string | null }>> {
    if (!(await this.shops.owns(user.id, id))) return { ok: false, reason: "forbidden" };
    return { ok: true, url: v.pos ? await this.catalogue.setGalleryPhoto(id, v.pos, v.photo) : await this.catalogue.setPhoto(id, v.photo) };
  }

  // ——— Admin ———

  @Get("admin/fournisseurs")
  @UseGuards(AdminOnly)
  all(): Promise<AdminSupplier[]> {
    return this.shops.all();
  }

  @Put("admin/fournisseurs/:id")
  @UseGuards(AdminOnly)
  async setStatus(@Param("id", new Zod(Uuid)) id: string, @Body(new Zod(SupplierStatusInput)) v: z.infer<typeof SupplierStatusInput>): Promise<Result> {
    return (await this.shops.setStatus(id, v.status, v.commission)) ? { ok: true } : { ok: false, reason: "missing" };
  }
}
