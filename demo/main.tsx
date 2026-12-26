import Link from "next/link";
import { StrictMode, useEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import PoliticaPage from "@/app/politica-de-datos/page";
import { HomeView, ServiciosList } from "@/components/HomeView";
import { horarios, prepararEjemplos, SERVICIOS } from "./almacen";
import { DetalleCita, Panel, Reagendar, Reservar } from "./paginas";
import "./estilos.css";

/** La app consulta los horarios a su servidor; aquí se calculan en el navegador. */
const fetchOriginal = window.fetch.bind(window);
window.fetch = async (input, init) => {
  if (typeof input !== "string" || !input.startsWith("/api/disponibilidad?")) return fetchOriginal(input, init);
  const q = new URLSearchParams(input.split("?")[1]);
  return Response.json({
    success: true,
    data: horarios(q.get("servicioId") ?? "", q.get("barberoId") ?? "", q.get("fecha") ?? ""),
  });
};

const suscribir = (aviso: () => void) => {
  window.addEventListener("hashchange", aviso);
  return () => window.removeEventListener("hashchange", aviso);
};

function Pagina({ ruta, query }: { ruta: string; query: URLSearchParams }) {
  const [, seccion, id, accion] = ruta.split("/");
  if (seccion === "reservar") return <Reservar servicio={query.get("servicio")} />;
  if (seccion === "cita" && id) return accion === "reagendar" ? <Reagendar id={id} /> : <DetalleCita id={id} query={query} />;
  if (seccion === "panel") return <Panel />;
  if (seccion === "politica-de-datos") return <PoliticaPage />;
  return <HomeView><ServiciosList servicios={SERVICIOS} /></HomeView>;
}

function App() {
  const hash = useSyncExternalStore(suscribir, () => window.location.hash);
  const [ruta = "/", query = ""] = hash.slice(1).split("?");
  useEffect(() => {
    // Con llaves: en Chrome scrollTo devuelve una promesa y React la tomaría como limpieza.
    window.scrollTo(0, 0);
  }, [ruta]);

  return (
    <>
      <div className="bg-brand px-4 py-2 text-sm text-on-brand">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <p><strong>Demo.</strong> Las citas se guardan solo en este navegador. No escribas datos reales.</p>
          {ruta.startsWith("/panel")
            ? <Link href="/reservar" className="font-semibold underline">Ver como cliente</Link>
            : <Link href="/panel" className="font-semibold underline">Ver panel del negocio</Link>}
        </div>
      </div>
      <Pagina key={hash} ruta={ruta} query={new URLSearchParams(query)} />
    </>
  );
}

prepararEjemplos();
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
