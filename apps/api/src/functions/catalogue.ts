import { vercelHandler } from "../bootstrap";
import { CatalogueModule } from "../services/catalogue/catalogue.module";

export default vercelHandler(CatalogueModule);
