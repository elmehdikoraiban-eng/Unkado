import { Module } from "@nestjs/common";
import { CoreModule } from "../../common/core.module";
import { CatalogueController } from "./catalogue.controller";
import { CatalogueService } from "./catalogue.service";

/** Service catalogue : produits, aperçu selon le quiz, photos, réglages. */
@Module({ imports: [CoreModule], controllers: [CatalogueController], providers: [CatalogueService] })
export class CatalogueModule {}
