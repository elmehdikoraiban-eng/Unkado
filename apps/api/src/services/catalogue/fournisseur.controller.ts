import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import {
  LowStockInput,
  OfferImportInput,
  SellerOfferInput,
  ShipInput,
  RequestReviewInput,
  type AdminProductRequest,
  type CatalogueHit,
  type OfferImportResult,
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

  /** Marketplace : chercher un produit du catalogue commun à vendre (« ids » : produits précis, séparés par des virgules). */
  @Get("fournisseur/catalogue")
  @UseGuards(SignedIn)
  find(@CurrentUser() user: User, @Query("q") q?: string, @Query("page") page?: string, @Query("ids") ids?: string): Promise<CatalogueHit[]> {
    const list = String(ids ?? "").split(",").filter((x) => /^[a-z0-9-]{2,80}$/.test(x)).slice(0, 24);
    return this.shops.catalogue(user.id, String(q ?? "").slice(0, 80), Number.parseInt(page ?? "0", 10) || 0, list);
  }

  /** « Est-ce celui-là ? » : produits du catalogue qui ressemblent au nom tapé, avant d'en demander un nouveau. */
  @Get("fournisseur/semblables")
  @UseGuards(SignedIn)
  similar(@Query("q") q?: string) {
    return this.shops.similar(String(q ?? "").slice(0, 120), 4);
  }

  /** « Je le vends » : son prix et son stock sur un produit du catalogue. */
  @Put("fournisseur/offres/:id")
  @UseGuards(SignedIn)
  async offer(@CurrentUser() user: User, @Param("id", new Zod(ProductId)) id: string, @Body(new Zod(SellerOfferInput)) v: z.infer<typeof SellerOfferInput>): Promise<Result> {
    return (await this.shops.setOffer(user.id, id, v.price, v.stock)) ? { ok: true } : { ok: false, reason: "forbidden" };
  }

  @Delete("fournisseur/offres/:id")
  @UseGuards(SignedIn)
  async removeOffer(@CurrentUser() user: User, @Param("id", new Zod(ProductId)) id: string): Promise<Result> {
    return (await this.shops.removeOffer(user.id, id)) ? { ok: true } : { ok: false, reason: "missing" };
  }

  /** Import Excel : lignes déjà lues dans le navigateur (référence ou nom, prix, stock). */
  @Post("fournisseur/import")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async import(@CurrentUser() user: User, @Body(new Zod(OfferImportInput)) v: z.infer<typeof OfferImportInput>): Promise<Result<{ result: OfferImportResult }>> {
    const result = await this.shops.importOffers(user.id, v.rows);
    return result ? { ok: true, result } : { ok: false, reason: "forbidden" };
  }

  /** Seuil de l'alerte « stock bas » par e-mail. */
  @Put("fournisseur/alerte")
  @UseGuards(SignedIn)
  async lowStock(@CurrentUser() user: User, @Body(new Zod(LowStockInput)) v: z.infer<typeof LowStockInput>): Promise<Result> {
    return (await this.shops.setLowStock(user.id, v.lowStock)) ? { ok: true } : { ok: false, reason: "missing" };
  }

  /** Le vendeur marque une commande « Préparé » ou « Envoyé » (null = annuler). */
  @Put("fournisseur/commandes/:id")
  @UseGuards(SignedIn)
  async ship(@CurrentUser() user: User, @Param("id", new Zod(Uuid)) id: string, @Body(new Zod(ShipInput)) v: z.infer<typeof ShipInput>): Promise<Result> {
    return (await this.shops.setShip(user.id, id, v.status)) ? { ok: true } : { ok: false, reason: "forbidden" };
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

  /** Produits demandés par les vendeurs, à valider. */
  @Get("admin/demandes")
  @UseGuards(AdminOnly)
  requests(): Promise<AdminProductRequest[]> {
    return this.shops.pendingRequests();
  }

  @Put("admin/demandes/:id")
  @UseGuards(AdminOnly)
  async review(@Param("id", new Zod(ProductId)) id: string, @Body(new Zod(RequestReviewInput)) v: z.infer<typeof RequestReviewInput>): Promise<Result> {
    return (await this.shops.review(id, v)) ? { ok: true } : { ok: false, reason: "missing" };
  }

  @Put("admin/fournisseurs/:id")
  @UseGuards(AdminOnly)
  async setStatus(@Param("id", new Zod(Uuid)) id: string, @Body(new Zod(SupplierStatusInput)) v: z.infer<typeof SupplierStatusInput>): Promise<Result> {
    return (await this.shops.setStatus(id, v.status, v.commission)) ? { ok: true } : { ok: false, reason: "missing" };
  }
}
