import { vercelHandler } from "../bootstrap";
import { PaiementsModule } from "../services/paiements/paiements.module";

export default vercelHandler(PaiementsModule);
