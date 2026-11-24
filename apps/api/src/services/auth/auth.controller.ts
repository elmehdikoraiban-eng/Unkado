import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { AccountInput, AvatarInput, genderOf, LoginInput, Password, SignupInput, type Me, type Result, type User } from "@mamanona/shared";
import { z } from "zod";
import { normalizeEmail } from "@mamanona/shared";
import { CurrentUser, SignedIn } from "../../common/guards";
import { clearCookie, sendDataImage, setCookie, Zod } from "../../common/http";
import { isOwnerEmail, SessionReader, SESSION_COOKIE, SIGNED_IN_COOKIE, TWO_YEARS } from "../../common/session";
import { AuthService } from "./auth.service";
import { sendMetaEvent } from "../../common/meta";
import { Tracking } from "../../common/tracking";
import { deliver } from "../../common/mailer";
import { resetMail } from "./resetMail";

const EmailCheck = z.object({ email: z.string().trim().email().max(120) });
const UUID_RE = /^[0-9a-f-]{36}$/;
const ForgotInput = z.object({ email: z.string().trim().email().max(120), lang: z.enum(["fr", "ar", "en"]).default("fr") });
const ResetToken = z.string().regex(/^[A-Za-z0-9_-]{20,64}$/);
const ResetInput = z.object({ token: ResetToken, password: Password });
/** Adresse du site dans les liens envoyés par e-mail (jamais l'en-tête Host, qu'un inconnu pourrait changer). */
const SITE = (process.env.PUBLIC_SITE_URL || "https://unkado.com").replace(/\/$/, "");

@Controller("auth")
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(SessionReader) private readonly session: SessionReader,
    @Inject(Tracking) private readonly tracking: Tracking,
  ) {}

  /** Qui est connecté (menu du haut, pages du compte). Remet aussi le repère « mn_in » lisible par la page. */
  @Get("me")
  async me(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<Me> {
    res.setHeader("cache-control", "no-store");
    const user = await this.session.user(req);
    if (!user) {
      clearCookie(res, SIGNED_IN_COOKIE);
      return { signedIn: false };
    }
    setCookie(res, SIGNED_IN_COOKIE, "1", TWO_YEARS, false);
    const [latest, admin, flags] = await Promise.all([this.auth.latestDossier(user.id), this.session.isAdmin(user), this.auth.partnerFlags(user.id)]);
    return { signedIn: true, ...user, latest, admin, owner: this.session.isOwner(user), ...flags };
  }

  @Post("signup")
  @HttpCode(200)
  async signup(@Body(new Zod(SignupInput)) input: z.infer<typeof SignupInput>, @Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<Result> {
    const clash = await this.auth.taken(input);
    if (clash) return { ok: false, reason: clash === "email" ? "emailTaken" : "phoneTaken" };
    // Le compte ne garde que le genre ; le rôle de la liste est gardé sur la liste elle-même.
    const { user, token } = await this.auth.create({ ...input, role: genderOf(input.role) === "m" ? "homme" : "femme" });
    this.startSession(res, token);
    await Promise.all([sendMetaEvent(req, "CompleteRegistration", user), this.tracking.link(req, user.id, true)]);
    return { ok: true };
  }

  /** Création de compte en deux temps : l'e-mail seul d'abord. Déjà un compte → la page propose de se connecter. */
  @Post("email")
  @HttpCode(200)
  async email(@Body(new Zod(EmailCheck)) input: z.infer<typeof EmailCheck>, @Req() req: Request): Promise<Result<{ exists: boolean }>> {
    const email = normalizeEmail(input.email);
    const exists = await this.auth.hasAccount(email);
    if (!exists) await this.tracking.lead(req, email);
    return { ok: true, exists };
  }

  @Post("login")
  @HttpCode(200)
  async login(@Body(new Zod(LoginInput)) input: z.infer<typeof LoginInput>, @Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<Result> {
    const ip = String(req.headers["x-forwarded-for"] ?? req.socket?.remoteAddress ?? "").split(",")[0].trim();
    const r = await this.auth.login(input.identifier, input.password, ip);
    if (!r.ok) return r;
    this.startSession(res, r.token);
    await this.tracking.link(req, r.user.id, false);
    return { ok: true };
  }

  /**
   * Mot de passe oublié : envoie un lien par e-mail. La réponse est toujours la même, qu'un compte existe ou non,
   * pour ne rien révéler à qui essaie des adresses au hasard.
   */
  @Post("forgot")
  @HttpCode(200)
  async forgot(@Body(new Zod(ForgotInput)) input: z.infer<typeof ForgotInput>): Promise<Result> {
    const r = await this.auth.startReset(normalizeEmail(input.email));
    if (r && "limit" in r) await this.auth.logMail("reset", r.email, r.userId, "limit", null);
    else if (r) {
      const err = await deliver(resetMail(input.lang, r.email, r.name, `${SITE}/${input.lang}/mot-de-passe?t=${r.token}`));
      await this.auth.logMail("reset", r.email, r.userId, err ? "failed" : "sent", err);
    }
    return { ok: true };
  }

  /** Le lien reçu est-il encore valable ? (la page montre sinon « lien expiré »). */
  @Post("reset/check")
  @HttpCode(200)
  async resetCheck(@Body(new Zod(z.object({ token: ResetToken }))) input: { token: string }): Promise<Result> {
    return (await this.auth.resetValid(input.token)) ? { ok: true } : { ok: false, reason: "expired" };
  }

  /** Nouveau mot de passe depuis le lien : la personne est connectée tout de suite. */
  @Post("reset")
  @HttpCode(200)
  async reset(@Body(new Zod(ResetInput)) input: z.infer<typeof ResetInput>, @Res({ passthrough: true }) res: Response): Promise<Result> {
    const token = await this.auth.finishReset(input.token, input.password);
    if (!token) return { ok: false, reason: "expired" };
    this.startSession(res, token);
    return { ok: true };
  }

  @Post("logout")
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<Result> {
    const token = this.session.token(req);
    if (token) await this.auth.closeSession(token);
    clearCookie(res, SESSION_COOKIE);
    clearCookie(res, SIGNED_IN_COOKIE);
    return { ok: true };
  }

  @Put("account")
  @UseGuards(SignedIn)
  async account(@CurrentUser() user: User, @Req() req: Request, @Body(new Zod(AccountInput)) v: z.infer<typeof AccountInput>): Promise<Result> {
    if (!v.password && !user.hasPassword) return { ok: false, reason: "passwordRequired" };
    const emailChanged = (user.email ?? "").trim().toLowerCase() !== v.email;
    // L'e-mail du propriétaire donne l'accès propriétaire : personne ne peut le prendre, et le propriétaire ne le quitte pas.
    if (emailChanged && (isOwnerEmail(user.email) || isOwnerEmail(v.email))) return { ok: false, reason: "emailTaken" };
    // Session volée ou ordinateur partagé : changer le mot de passe ou l'e-mail demande le mot de passe actuel.
    if (user.hasPassword && (v.password || emailChanged)) {
      const check = await this.auth.checkCurrent(user.id, v.currentPassword);
      if (check !== "ok") return { ok: false, reason: check === "locked" ? "locked" : "currentWrong" };
    }
    const clash = await this.auth.taken(v, user.id);
    if (clash) return { ok: false, reason: clash === "email" ? "emailTaken" : "phoneTaken" };
    await this.auth.update(user.id, { ...v, password: v.password || null }, this.session.token(req));
    return { ok: true };
  }

  @Put("avatar")
  @UseGuards(SignedIn)
  async setAvatar(@CurrentUser() user: User, @Body(new Zod(AvatarInput)) v: z.infer<typeof AvatarInput>): Promise<Result<{ url: string | null }>> {
    return { ok: true, url: await this.auth.setAvatar(user.id, v.photo) };
  }

  /** Photo de profil. L'adresse change à chaque nouvelle photo (?v=…), donc elle se garde en cache. */
  @Get("avatar/:id")
  async avatar(@Param("id") id: string, @Res() res: Response) {
    return sendDataImage(res, UUID_RE.test(id) ? await this.auth.avatar(id) : null);
  }

  private startSession(res: Response, token: string) {
    setCookie(res, SESSION_COOKIE, token, TWO_YEARS);
    setCookie(res, SIGNED_IN_COOKIE, "1", TWO_YEARS, false);
  }
}
