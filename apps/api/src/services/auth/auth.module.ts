import { Module } from "@nestjs/common";
import { CoreModule } from "../../common/core.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";

/** Service auth : inscription, connexion, session, compte, photo de profil. */
@Module({ imports: [CoreModule], controllers: [AuthController], providers: [AuthService] })
export class AuthModule {}
