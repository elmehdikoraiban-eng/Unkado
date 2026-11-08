import { Module } from "@nestjs/common";
import { CoreModule } from "../../common/core.module";
import { AdminController } from "./admin.controller";
import { AdminService } from "./admin.service";

/** Service admin : tableau de bord, virements, dossiers, utilisateurs, rôles. */
@Module({ imports: [CoreModule], controllers: [AdminController], providers: [AdminService] })
export class AdminModule {}
