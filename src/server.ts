import express from "express";
import cors from "cors";
import { MikroORM, RequestContext } from "@mikro-orm/core";
import mikroConfig from "./mikro-orm.config";
import { membersRouter } from "./routes/members";
import { groupsRouter } from "./routes/groups";
import { expensesRouter } from "./routes/expenses";

async function main() {
  // Inic ORM y conexión MySQL
  const orm = await MikroORM.init(mikroConfig);

  const app = express();
  app.use(cors());
  app.use(express.json());

  // cada request c/ su propio EntityManager aislado
  app.use((req, res, next) => {
    RequestContext.create(orm.em.fork(), next);
  });

  // Rutas
  app.use("/members", membersRouter);
  app.use("/groups", groupsRouter);
  app.use("/expenses", expensesRouter);

  const PORT = 3001;
  app.listen(PORT, () => {
    console.log(`API running on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:");
  console.error(err);
});
