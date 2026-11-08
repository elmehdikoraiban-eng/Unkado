import { Module } from "@nestjs/common";
import { AdminModule } from "./services/admin/admin.module";
import { AuthModule } from "./services/auth/auth.module";
import { CatalogueModule } from "./services/catalogue/catalogue.module";
import { DossiersModule } from "./services/dossiers/dossiers.module";
import { PaiementsModule } from "./services/paiements/paiements.module";

/** Les 5 services ensemble, pour le développement local et les tests. En ligne, chacun tourne dans sa propre fonction. */
@Module({ imports: [AuthModule, CatalogueModule, DossiersModule, PaiementsModule, AdminModule] })
export class AppModule {}
