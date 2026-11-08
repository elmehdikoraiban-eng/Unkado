import { vercelHandler } from "../bootstrap";
import { AdminModule } from "../services/admin/admin.module";

export default vercelHandler(AdminModule);
