import { vercelHandler } from "../bootstrap";
import { DossiersModule } from "../services/dossiers/dossiers.module";

export default vercelHandler(DossiersModule);
