import { Module } from "@nestjs/common";
import { CoreModule } from "../../common/core.module";
import { DossiersController } from "./dossiers.controller";
import { DossiersService } from "./dossiers.service";

/** Service dossiers : créer, voir, partager, mot de passe, épingler, livraison. */
@Module({ imports: [CoreModule], controllers: [DossiersController], providers: [DossiersService] })
export class DossiersModule {}
