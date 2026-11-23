import { Module } from "@nestjs/common";
import { CoreModule } from "../../common/core.module";
import { AffiliationController } from "./affiliation.controller";
import { AffiliationService } from "./affiliation.service";
import { DossiersController } from "./dossiers.controller";
import { DossiersService } from "./dossiers.service";
import { CatalogueService } from "../catalogue/catalogue.service";

/** Service dossiers : créer, voir, partager, mot de passe, épingler, livraison, affiliation. */
// AffiliationController en premier : sinon « GET dossiers/affiliation » serait pris pour un code de liste.
@Module({ imports: [CoreModule], controllers: [AffiliationController, DossiersController], providers: [DossiersService, AffiliationService, CatalogueService] })
export class DossiersModule {}
