import {
  createParamDecorator,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { User } from "@mamanona/shared";
import { SessionReader, type RequestWithUser } from "./session";

const request = (ctx: ExecutionContext) => ctx.switchToHttp().getRequest<RequestWithUser>();

/** Il faut être connecté, sinon 401 { ok: false, reason: "noname" } : le site propose alors de se connecter. */
@Injectable()
export class SignedIn implements CanActivate {
  constructor(@Inject(SessionReader) private readonly session: SessionReader) {}
  async canActivate(ctx: ExecutionContext) {
    if (!(await this.session.user(request(ctx)))) throw new UnauthorizedException({ ok: false, reason: "noname" });
    return true;
  }
}

/** Réservé aux comptes admin (propriétaire, ou ajoutés dans Admin → Rôles). */
@Injectable()
export class AdminOnly implements CanActivate {
  constructor(@Inject(SessionReader) private readonly session: SessionReader) {}
  async canActivate(ctx: ExecutionContext) {
    if (!(await this.session.isAdmin(await this.session.user(request(ctx))))) throw new ForbiddenException({ ok: false, reason: "forbidden" });
    return true;
  }
}

/** Réservé au propriétaire du site. */
@Injectable()
export class OwnerOnly implements CanActivate {
  constructor(@Inject(SessionReader) private readonly session: SessionReader) {}
  async canActivate(ctx: ExecutionContext) {
    if (!this.session.isOwner(await this.session.user(request(ctx)))) throw new ForbiddenException({ ok: false, reason: "owner" });
    return true;
  }
}

/** Charge l'utilisateur s'il est connecté, sans rien exiger (pages ouvertes aux visiteurs). */
@Injectable()
export class Viewer implements CanActivate {
  constructor(@Inject(SessionReader) private readonly session: SessionReader) {}
  async canActivate(ctx: ExecutionContext) {
    await this.session.user(request(ctx));
    return true;
  }
}

/** Utilisateur chargé par un garde : toujours présent avec SignedIn, null possible avec Viewer. */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): User => request(ctx).user as User);
