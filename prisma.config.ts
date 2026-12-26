import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Puede faltar al instalar: `prisma generate` no necesita la base de datos.
    url: process.env.DATABASE_URL ?? "",
  },
});
