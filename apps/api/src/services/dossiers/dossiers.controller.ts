import { CatalogueService } from "../catalogue/catalogue.service";
import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Put, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import {
  type DossierPreview,
  type DossierBrowse,
  AddProductInput,
  Code,
  GiftInput,
  OfferInput,
  CreateDossierInput,
  REF_CODE_RE,
  REF_COOKIE,
  DeliveryInput,
  PinInput,
  RestPotInput,
  SharedInput,
  UnlockInput,
  Uuid,
  type CategoryId,
  buildList,
  completeAnswers,
  type DossierPage,
  type DossierSummary,
  type Result,
  type User,
} from "@mamanona/shared";
import type { z } from "zod";
import { accessCookie, Domain } from "../../common/domain";
import { CurrentUser, SignedIn, Viewer } from "../../common/guards";
import { SessionReader } from "../../common/session";
import { readCookie, sendDataImage, setCookie, Zod } from "../../common/http";
import { sendMetaEvent } from "../../common/meta";
import { AffiliationService } from "./affiliation.service";
import { DossiersService } from "./dossiers.service";

const CodeParam = new Zod(Code);
const ONE_YEAR = 60 * 60 * 24 * 365;

const LIST_PRIORITIES: string[] = ["must", "useful"];

@Controller("dossiers")
export class DossiersController {
  constructor(
    @Inject(DossiersService) private readonly dossiers: DossiersService,
    @Inject(Domain) private readonly domain: Domain,
    @Inject(AffiliationService) private readonly affiliation: AffiliationService,
    @Inject(SessionReader) private readonly session: SessionReader,
    @Inject(CatalogueService) private readonly catalogue: CatalogueService,
  ) {}

  @Post()
  @HttpCode(200)
  @UseGuards(SignedIn)
  async create(@CurrentUser() user: User, @Req() req: Request, @Body(new Zod(CreateDossierInput)) v: z.infer<typeof CreateDossierInput>): Promise<Result<{ code: string }>> {
    // Venue par le lien d'un affilié (cookie posé par le site) : la liste garde son code.
    const ref = readCookie(req, REF_COOKIE);
    const refCode = await this.affiliation.validRef(ref && REF_CODE_RE.test(ref) ? ref : null, user.id);
    // Rien de choisi (le questionnaire n'a plus l'écran des produits) : les indispensables qui ont de vrais produits en boutique,
    // comme cochés d'avance avant ; sinon le serveur reprenait l'ancienne liste par défaut (ex. seulement « Chemises de nuit »).
    let products = v.products;
    let qtys: Record<string, number> | undefined;
    if (!products?.length) {
      const list = await this.catalogue.preview(v.topics as CategoryId[], v.answers).catch(() => []);
      const withModels = list.some((p) => p.models) ? list.filter((p) => p.models) : list;
      // Naissance (2026-11-24, « c'est très petit ») : en plus des idées de base, toutes les idées essentielles et utiles des sujets choisis.
      // Les gadgets (« bonus ») restent dans Parcourir.
      const fuller = v.occasion === "naissance"
        ? new Set(buildList(completeAnswers(v.answers, v.topics as CategoryId[]), "confort").lines.filter((l) => l.fits && !l.maybeOwned && LIST_PRIORITIES.includes(l.priority)).map((l) => l.id))
        : new Set<string>();
      const pre = withModels.filter((p) => p.pre || (p.available && fuller.has(p.id))).map((p) => ({ id: p.id, qty: p.qty }));
      // Une pièce par idée (2026-11-24) : le vrai produit qui colle au quiz (saison, fille/garçon, taille), dans la gamme choisie.
      const picked = await this.catalogue.modelsFor(pre, v.answers).catch(() => pre);
      if (picked.length) {
        products = picked.map((p) => p.id);
        qtys = Object.fromEntries(picked.map((p) => [p.id, p.qty]));
      }
    }
    const code = await this.dossiers.create({ refCode,
      ownerId: user.id, ownerRole: v.role, babyName: v.babyName, shared: v.shared, mode: v.mode, lang: v.lang, occasion: v.occasion,
      topics: v.topics as CategoryId[], answers: v.answers, products, qtys,
    });
    if (!code) return { ok: false, reason: "noproducts" };
    // Pub Meta : « liste créée » = Lead (même event_id que le pixel du navigateur).
    await sendMetaEvent(req, "Lead", user);
    return { ok: true, code };
  }

  @Get("mine")
  @UseGuards(SignedIn)
  mine(@CurrentUser() user: User): Promise<DossierSummary[]> {
    return this.dossiers.of(user.id);
  }

  /** Photo d'un cadeau libre (l'adresse change avec la photo, on peut la garder en cache). */
  @Get("photo/:itemId")
  async photo(@Param("itemId") itemId: string, @Res() res: Response) {
    return sendDataImage(res, Uuid.safeParse(itemId).success ? await this.dossiers.itemPhoto(itemId) : null);
  }

  /** « Je l'offre » (MVP) : le proche réserve le cadeau et l'achète où il veut. */
  @Post("offer")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async offer(@CurrentUser() user: User, @Body(new Zod(OfferInput)) v: z.infer<typeof OfferInput>, @Req() req: Request): Promise<Result> {
    if ((await this.domain.accessState(req, v.code, user.id)) !== "open") return { ok: false, reason: "locked" };
    const r = await this.dossiers.offer(v.code, v.itemId, user.id, v.note);
    return r === "ok" ? { ok: true } : { ok: false, reason: r };
  }

  @Delete("offer/:itemId")
  @UseGuards(SignedIn)
  async unoffer(@Param("itemId", new Zod(Uuid)) itemId: string, @CurrentUser() user: User): Promise<Result> {
    return (await this.dossiers.unoffer(itemId, user.id)) ? { ok: true } : { ok: false, reason: "missing" };
  }

  /** La créatrice ajoute un cadeau à elle : nom, prix indicatif, lien, photo. */
  @Post(":code/gifts")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async addGift(@Param("code", CodeParam) code: string, @CurrentUser() user: User, @Body(new Zod(GiftInput)) v: z.infer<typeof GiftInput>): Promise<Result> {
    return (await this.dossiers.addGift(code, user.id, v)) ? { ok: true } : { ok: false, reason: "missing" };
  }

  /** La créatrice ajoute une de nos idées de cadeaux à sa liste. */
  @Post(":code/products")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async addProduct(@Param("code", CodeParam) code: string, @CurrentUser() user: User, @Body(new Zod(AddProductInput)) v: z.infer<typeof AddProductInput>): Promise<Result> {
    return (await this.dossiers.addProduct(code, user.id, v.productId, v.qty)) ? { ok: true } : { ok: false, reason: "missing" };
  }

  /** Onglet « Parcourir » de la créatrice (voir DossiersService.browse). */
  @Get(":code/browse")
  @UseGuards(SignedIn)
  async browse(@Param("code", CodeParam) code: string, @CurrentUser() user: User): Promise<Result<DossierBrowse>> {
    const b = await this.dossiers.browse(code, user.id);
    return b ? { ok: true, ...b } : { ok: false, reason: "missing" };
  }

  /** Infos de l'image d'aperçu du lien (voir DossiersService.preview). */
  @Get(":code/preview")
  async preview(@Param("code") code: string, @Res({ passthrough: true }) res: Response): Promise<DossierPreview | { missing: true }> {
    res.setHeader("cache-control", "no-store");
    if (!Code.safeParse(code).success) return { missing: true };
    return (await this.dossiers.preview(code)) ?? { missing: true };
  }

  /** Page d'un dossier : son contenu, ou pourquoi on ne peut pas le voir. */
  @Get(":code")
  @UseGuards(Viewer)
  async view(@Param("code") code: string, @CurrentUser() user: User | null, @Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<DossierPage> {
    res.setHeader("cache-control", "no-store");
    if (!Code.safeParse(code).success) return { state: "missing" };
    // L'admin ouvre toutes les listes sans taper le code d'accès.
    const admin = await this.session.isAdmin(user);
    const access = await this.domain.accessState(req, code, user?.id ?? null, admin);
    if (access !== "open") return { state: access };
    const dossier = await this.dossiers.view(code, user?.id ?? null, admin);
    if (!dossier) return { state: "missing" };
    if (dossier === "private") return { state: "private" };
    return { state: "open", dossier };
  }

  /** Le proche entre le mot de passe donné par la maman ; le navigateur garde ensuite un cookie signé pour ce dossier. */
  @Post(":code/unlock")
  @HttpCode(200)
  async unlock(@Param("code", CodeParam) code: string, @Body(new Zod(UnlockInput)) v: z.infer<typeof UnlockInput>, @Res({ passthrough: true }) res: Response): Promise<Result> {
    const r = await this.dossiers.unlock(code, v.password);
    if (!r.ok) return r;
    setCookie(res, accessCookie(code), r.cookie, ONE_YEAR);
    return { ok: true };
  }

  @Post(":code/access/reset")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async resetAccess(@Param("code", CodeParam) code: string, @CurrentUser() user: User): Promise<Result<{ password: string }>> {
    const password = await this.dossiers.resetAccess(code, user.id);
    return password ? { ok: true, password } : { ok: false, reason: "missing" };
  }

  @Put(":code/shared")
  @UseGuards(SignedIn)
  async setShared(@Param("code", CodeParam) code: string, @CurrentUser() user: User, @Body(new Zod(SharedInput)) v: z.infer<typeof SharedInput>): Promise<Result> {
    await this.dossiers.setShared(code, user.id, v.shared);
    return { ok: true };
  }

  @Put(":code/delivery")
  @UseGuards(SignedIn)
  async setDelivery(@Param("code", CodeParam) code: string, @CurrentUser() user: User, @Body(new Zod(DeliveryInput)) v: z.infer<typeof DeliveryInput>): Promise<Result> {
    await this.dossiers.setDelivery(code, user.id, v);
    return { ok: true };
  }

  /** La créatrice passe le reste en cagnotte (ou revient à la liste normale tant que personne n'a participé). */
  @Put(":code/rest-pot")
  @UseGuards(SignedIn)
  async setRestPot(@Param("code", CodeParam) code: string, @CurrentUser() user: User, @Body(new Zod(RestPotInput)) v: z.infer<typeof RestPotInput>): Promise<Result> {
    return (await this.dossiers.setRestPot(code, user.id, v.on)) ? { ok: true } : { ok: false, reason: "locked" };
  }

  /** « Finaliser ma liste » : la liste se ferme, la cagnotte payée devient un crédit pour La boutique. */
  @Post(":code/finalize")
  @HttpCode(200)
  @UseGuards(SignedIn)
  async finalize(@Param("code", CodeParam) code: string, @CurrentUser() user: User): Promise<Result> {
    const r = await this.dossiers.finalize(code, user.id);
    return r === "ok" ? { ok: true } : { ok: false, reason: r };
  }

  @Put(":code/pin")
  @UseGuards(SignedIn)
  async pin(@Param("code", CodeParam) code: string, @CurrentUser() user: User, @Body(new Zod(PinInput)) v: z.infer<typeof PinInput>): Promise<Result> {
    return (await this.dossiers.setPinned(code, user.id, v.pin)) ? { ok: true } : { ok: false, reason: "missing" };
  }

  @Delete(":code")
  @UseGuards(SignedIn)
  async remove(@Param("code", CodeParam) code: string, @CurrentUser() user: User): Promise<Result> {
    const r = await this.dossiers.remove(code, user.id);
    return r === "ok" ? { ok: true } : { ok: false, reason: r };
  }

  @Delete(":code/items/:itemId")
  @UseGuards(SignedIn)
  async removeItem(@Param("code", CodeParam) code: string, @Param("itemId", new Zod(Uuid)) itemId: string, @CurrentUser() user: User): Promise<Result> {
    await this.dossiers.removeItem(code, user.id, itemId);
    return { ok: true };
  }
}
