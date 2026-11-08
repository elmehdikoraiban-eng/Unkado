import { vercelHandler } from "../bootstrap";
import { AuthModule } from "../services/auth/auth.module";

export default vercelHandler(AuthModule);
