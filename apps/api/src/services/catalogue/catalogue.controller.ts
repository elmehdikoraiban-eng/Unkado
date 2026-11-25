import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put, Query, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import {
  PhotoInput,
  PreviewInput,
  PRODUCT_ID_RE,
  ProductId,
  ProductInput,
  SettingsInput,
  type CategoryId,
  type PreviewProduct,
  type Product,
  type Result,
  type Settings,
  type ShopProduct,
} from "@mamanona/shared";
import type { z } from "zod";
import { Domain } from "../../common/domain";
import { AdminOnly } from "../../common/guards";
import { sendDataImage, Zod } from "../../common/http";
import { CatalogueService } from "./catalogue.service";

@Controller()
export class CatalogueController {
  constructor(
    @Inject(CatalogueService) private readonly catalogue: CatalogueService,
    @Inject(Domain) private readonly domain: Domain,
  ) {}

  /** Produits conseillés d'après le quiz, avant de créer la liste. */
  @Post("catalogue/preview")
  @HttpCode(200)
  async preview(@Body(new Zod(PreviewInput)) v: z.infer<typeof PreviewInput>): Promise<Result<{ products: PreviewProduct[] }>> {
    return { ok: true, products: await this.catalogue.preview(v.topics as CategoryId[], v.answers) };
  }

  /** Photo d'un produit. « /api/photo/… » reste valable pour les photos envoyées avant la migration. */
  @Get(["catalogue/photo/:id", "photo/:id"])
  async photo(@Param("id") id: string, @Res() res: Response) {
    return sendDataImage(res, PRODUCT_ID_RE.test(id) ? await this.catalogue.photo(id) : null);
  }

  /** Photo en plus d'un produit (carrousel). */
  @Get("catalogue/photo/:id/:pos")
  async galleryPhoto(@Param("id") id: string, @Param("pos") pos: string, @Res() res: Response) {
    const n = Number(pos);
    return sendDataImage(res, PRODUCT_ID_RE.test(id) && [1, 2, 3].includes(n) ? await this.catalogue.galleryPhoto(id, n) : null);
  }

  /** Boutique « Acheter pour moi » : produits en vente, vrai prix, disponible ou non. */
  @Get("catalogue/shop")
  shop(): Promise<ShopProduct[]> {
    return this.catalogue.shop();
  }

  /** Catalogue des boutiques marocaines : recherche par mots et/ou sujet, 48 par page. */
  @Get("catalogue/search")
  search(@Query("q") q?: string, @Query("cat") cat?: string, @Query("page") page?: string, @Query("type") type?: string): Promise<ShopProduct[]> {
    const category = cat && /^[a-z0-9]{2,20}$/.test(cat) ? cat : null;
    const idea = type && /^[a-z0-9-]{2,40}$/.test(type) ? type : null;
    return this.catalogue.search(String(q ?? "").slice(0, 80), category, Number.parseInt(page ?? "0", 10) || 0, idea);
  }

  /** Coordonnées du virement et délai de réservation, montrés aux proches. */
  @Get("catalogue/settings")
  async settings(): Promise<Settings> {
    return this.domain.settings();
  }

  // ——— Admin ———

  @Get("catalogue/products")
  @UseGuards(AdminOnly)
  products(): Promise<Product[]> {
    return this.catalogue.list();
  }

  /** Admin : les produits des boutiques marocaines (onglet Produits et stock → Boutiques). */
  @Get("catalogue/admin/boutiques")
  @UseGuards(AdminOnly)
  shopProducts(@Query("q") q?: string, @Query("cat") cat?: string, @Query("shop") shop?: string, @Query("etat") etat?: string, @Query("page") page?: string, @Query("photos") photos?: string) {
    return this.catalogue.adminShopProducts({
      photos: photos === "1",
      q: String(q ?? "").slice(0, 80),
      category: cat && /^[a-z0-9]{2,20}$/.test(cat) ? cat : null,
      shop: shop ? String(shop).slice(0, 60) : null,
      state: etat === "visible" || etat === "hidden" ? etat : "",
      page: Number.parseInt(page ?? "0", 10) || 0,
    });
  }

  /** Admin → Produits et stock → Doublons à vérifier. */
  @Get("catalogue/admin/doublons")
  @UseGuards(AdminOnly)
  dupGroups(@Query("page") page?: string) {
    return this.catalogue.dupGroups(Math.min(500, Number.parseInt(page ?? "0", 10) || 0));
  }

  /** Fusionne des doublons dans la fiche « keep ». */
  @Post("catalogue/admin/doublons/fusion")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async merge(@Body() v: { keep?: unknown; ids?: unknown }): Promise<Result> {
    const ok = (x: unknown): x is string => typeof x === "string" && /^[a-z0-9-]{2,80}$/.test(x);
    const ids = Array.isArray(v?.ids) ? v.ids.filter(ok) : [];
    if (!ok(v?.keep) || !ids.includes(v.keep) || ids.length < 2) return { ok: false, reason: "invalid" };
    return (await this.catalogue.mergeProducts(v.keep, ids)) ? { ok: true } : { ok: false, reason: "invalid" };
  }

  /** « Pas des doublons » : le groupe ne revient plus. */
  @Post("catalogue/admin/doublons/ignorer")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async ignoreDup(@Body() v: { key?: unknown }): Promise<Result> {
    if (typeof v?.key !== "string" || !/^[a-z0-9-]{2,80}( [a-z0-9-]{2,80}){1,9}$/.test(v.key)) return { ok: false, reason: "invalid" };
    await this.catalogue.ignoreDup(v.key);
    return { ok: true };
  }

  @Post("catalogue/admin/boutiques/:id")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async saveShopProduct(@Param("id") id: string, @Body() v: { active?: unknown; category?: unknown }): Promise<Result> {
    const category = typeof v?.category === "string" && /^[a-z0-9]{2,20}$/.test(v.category) ? v.category : null;
    if (!/^[a-z0-9-]{2,80}$/.test(id) || !category) return { ok: false, reason: "invalid" };
    return (await this.catalogue.saveShopProduct(id, { active: v.active === true, category })) ? { ok: true } : { ok: false, reason: "invalid" };
  }

  @Post("catalogue/products")
  @HttpCode(200)
  @UseGuards(AdminOnly)
  async saveProduct(@Body(new Zod(ProductInput)) v: z.infer<typeof ProductInput>): Promise<Result<{ id: string }>> {
    const id = await this.catalogue.save(v);
    return id ? { ok: true, id } : { ok: false, reason: "invalid" };
  }

  @Put("catalogue/products/:id/photo")
  @UseGuards(AdminOnly)
  async setPhoto(
    @Param("id", new Zod(ProductId)) id: string,
    @Body(new Zod(PhotoInput)) v: z.infer<typeof PhotoInput>,
  ): Promise<Result<{ url: string | null }>> {
    return { ok: true, url: v.pos ? await this.catalogue.setGalleryPhoto(id, v.pos, v.photo) : await this.catalogue.setPhoto(id, v.photo) };
  }

  @Put("catalogue/settings")
  @UseGuards(AdminOnly)
  async saveSettings(@Body(new Zod(SettingsInput)) v: z.infer<typeof SettingsInput>): Promise<Result> {
    await this.catalogue.saveSettings(v);
    return { ok: true };
  }
}
