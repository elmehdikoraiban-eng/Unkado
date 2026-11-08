import { AppModule } from "./app.module";
import { createApp } from "./bootstrap";

/** Développement local : toute l'API sur http://localhost:4000/api. */
const port = Number(process.env.PORT ?? 4000);
createApp(AppModule).then(async (app) => {
  await app.listen(port);
  console.log(`API Mamanona prête sur http://localhost:${port}/api`);
});
