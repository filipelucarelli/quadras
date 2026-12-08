import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { restRouter } from "../rest";
import { ensureDefaultCourts } from "../db";
import { serveStatic, setupVite } from "./vite";

async function startServer() {
  const app = express();
  const server = createServer(app);

  await ensureDefaultCourts();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api", restRouter);

  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  //porta do projeto 3000
  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT inválida");
  }

  server.listen(port, "0.0.0.0", () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
  });
}

startServer().catch(error => {
  console.error("Falha ao iniciar o servidor:", error);
  process.exit(1);
});
