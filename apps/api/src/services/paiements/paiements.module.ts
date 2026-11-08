import { Module } from "@nestjs/common";
import { CoreModule } from "../../common/core.module";
import { PaiementsController } from "./paiements.controller";
import { PaiementsService } from "./paiements.service";

/** Service paiements : réserver un cadeau, reçu de virement, annuler ; validation des virements par l'admin. */
@Module({ imports: [CoreModule], controllers: [PaiementsController], providers: [PaiementsService] })
export class PaiementsModule {}
