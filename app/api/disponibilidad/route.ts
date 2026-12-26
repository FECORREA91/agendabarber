import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getSlots } from "@/lib/booking/availability";
import { availabilityQuerySchema } from "@/lib/domain/schemas";
import { log } from "@/lib/log";

/** GET /api/disponibilidad?servicioId=…&barberoId=…|cualquiera&fecha=YYYY-MM-DD[&excluir=citaId] */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const parsed = availabilityQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Parámetros inválidos" }, { status: 400 });
  }

  // Solo el panel puede ignorar la antelación mínima o excluir una cita del cálculo.
  const isAdmin = params.admin === "1" && (await getSession()) !== null;
  try {
    const slots = await getSlots(parsed.data.servicioId, parsed.data.barberoId, parsed.data.fecha, {
      ignoreLeadTime: isAdmin,
      excludeCitaId: isAdmin ? params.excluir : undefined,
    });
    return NextResponse.json(
      { success: true, data: slots },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    log.error("Error calculando disponibilidad", error);
    return NextResponse.json({ success: false, error: "No se pudo consultar la disponibilidad" }, { status: 500 });
  }
}
