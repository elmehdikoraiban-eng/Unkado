import { Module } from "@nestjs/common";
import { CoreModule } from "../../common/core.module";
import { AdminController } from "./admin.controller";
import { AdminService } from "./admin.service";
import { AdminMessagesController, ContactController } from "./contact.controller";
import { ContactService } from "./contact.service";
import { TrackController } from "./track.controller";

/** Service admin : tableau de bord, virements, dossiers, utilisateurs, rôles, et les messages de la page Contact. */
@Module({ imports: [CoreModule], controllers: [AdminController, AdminMessagesController, ContactController, TrackController], providers: [AdminService, ContactService] })
export class AdminModule {}
