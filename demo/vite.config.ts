import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

const demo = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(demo, "..");

/** Cambia las server actions de la app por versiones que guardan en el navegador. */
function accionesDemo(): Plugin {
  return {
    name: "acciones-demo",
    enforce: "pre",
    resolveId(source, importer) {
      if (!/^\.\.?\/actions$/.test(source) || !importer) return null;
      const desde = importer.replaceAll("\\", "/");
      if (desde.includes("/app/reservar/")) return path.join(demo, "acciones-reserva.ts");
      if (desde.includes("/app/cita/")) return path.join(demo, "acciones-cita.ts");
      throw new Error(`La demo no tiene reemplazo para ${source} desde ${importer}`);
    },
  };
}

export default defineConfig({
  root: demo,
  // Rutas relativas: funciona en cualquier subcarpeta, como /agendabarber/.
  base: "./",
  plugins: [accionesDemo(), tailwindcss()],
  resolve: {
    alias: [
      { find: "next/link", replacement: path.join(demo, "Link.tsx") },
      { find: /^@\//, replacement: `${raiz.replaceAll("\\", "/")}/` },
    ],
  },
  build: { outDir: path.join(raiz, "dist-demo"), emptyOutDir: true },
});
