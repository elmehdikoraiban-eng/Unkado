import { Module } from "@nestjs/common";
import { CoreModule } from "../../common/core.module";
import { CatalogueController } from "./catalogue.controller";
import { CatalogueService } from "./catalogue.service";
import { FournisseurController } from "./fournisseur.controller";
import { FournisseurService } from "./fournisseur.service";

/** Service catalogue : produits, aperçu selon le quiz, photos, réglages, espace fournisseur. */
@Module({ imports: [CoreModule], controllers: [CatalogueController, FournisseurController], providers: [CatalogueService, FournisseurService] })
export class CatalogueModule {}
