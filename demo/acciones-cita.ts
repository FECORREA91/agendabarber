import type { CitaActionState } from "@/app/cita/[token]/actions";
import { canClientModify } from "@/lib/domain/policy";
import { ANY_BARBER } from "@/lib/domain/schemas";
import { buscarCita, cambiarEstado, moverCita, NEGOCIO, type Cita } from "./almacen";

const NO_EXISTE = "Esta cita no está en este navegador.";

function modificable(id: string): { cita: Cita } | { error: string } {
  const cita = buscarCita(id);
  if (!cita) return { error: NO_EXISTE };
  const permiso = canClientModify({ inicio: new Date(cita.inicio), estado: cita.estado }, new Date(), NEGOCIO.antelacionCancelarMin);
  return permiso.ok ? { cita } : { error: permiso.reason };
}

export async function confirmarAction(id: string): Promise<CitaActionState> {
  if (!buscarCita(id)) return { error: NO_EXISTE };
  cambiarEstado(id, "CONFIRMADA");
  window.location.hash = `/cita/${id}?confirmada=1`;
  return {};
}

export async function cancelarAction(id: string): Promise<CitaActionState> {
  const res = modificable(id);
  if ("error" in res) return res;
  cambiarEstado(id, "CANCELADA");
  window.location.hash = `/cita/${id}?cancelada=1`;
  return {};
}

export async function reagendarAction(id: string, _prev: CitaActionState, formData: FormData): Promise<CitaActionState> {
  const inicio = new Date(String(formData.get("inicio")));
  if (Number.isNaN(inicio.getTime())) return { error: "Selecciona un nuevo horario." };
  const res = modificable(id);
  if ("error" in res) return res;
  const barberoId = formData.get("barberoId") === ANY_BARBER ? ANY_BARBER : res.cita.barberoId;
  if (!moverCita(res.cita, barberoId, inicio)) return { error: "Ese horario acaba de ser tomado. Elige otro, por favor." };
  window.location.hash = `/cita/${id}?reagendada=1`;
  return {};
}
