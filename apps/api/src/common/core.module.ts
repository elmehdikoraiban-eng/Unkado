import { Global, Module } from "@nestjs/common";
import { createSql, SQL } from "./db";
import { Domain } from "./domain";
import { AdminOnly, OwnerOnly, SignedIn, Viewer } from "./guards";
import { SessionReader } from "./session";

/** Ce que chaque service reçoit : la base, la lecture de session, les gardes et les règles communes. */
@Global()
@Module({
  providers: [{ provide: SQL, useFactory: () => createSql() }, SessionReader, Domain, SignedIn, AdminOnly, OwnerOnly, Viewer],
  exports: [SQL, SessionReader, Domain, SignedIn, AdminOnly, OwnerOnly, Viewer],
})
export class CoreModule {}
