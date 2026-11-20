import { AppModule } from "../app.module";
import { vercelHandler } from "../bootstrap";

/**
 * Toute l'API dans une seule fonction Vercel. Les 5 services (auth, catalogue, dossiers, paiements, admin)
 * restent des modules séparés dans le code, mais un seul démarrage à froid sert toutes les pages :
 * une page qui demande la session, le catalogue et les réglages ne réveille plus trois fonctions.
 */
export default vercelHandler(AppModule);
