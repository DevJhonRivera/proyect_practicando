import CondicionesServicio from "./CondicionesServicio";
import FotosDiagnostico from "./FotosDiagnostico";
const moneda = (valor) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(Number(valor || 0));
const fecha = (valor) => new Date(valor).toLocaleString("es-CO", { timeZone: "America/Bogota" });
export function FirmaDibujada({ puntos = [] }) {
  const trazos = [];
  for (const [x, y, inicio] of puntos) {
    if (inicio || !trazos.length) trazos.push([]);
    trazos.at(-1).push(`${x * 720},${y * 220}`);
  }
  return <svg viewBox="0 0 720 220" className="h-32 w-full rounded border bg-white" aria-label="Firma del cliente">{trazos.map((trazo, i) => <polyline key={i} points={trazo.join(" ")} fill="none" stroke="black" strokeWidth="2" />)}</svg>;
}
export default function DocumentoServicio({ documento, plegarCondiciones = false }) {
  const contenido = typeof documento.contenido === "string" ? JSON.parse(documento.contenido) : documento.contenido;
  const { datos: d, condiciones: c } = contenido;
  const cotizacion = documento.tipo === "COTIZACION";
  const garantia = d.garantia?.esGarantia;
  const titulo = (garantia
    ? { COTIZACION: "Solicitud y autorización de atención por garantía", DIAGNOSTICO: "Diagnóstico de ingreso por garantía", ENTREGA: "Acta de entrega de atención por garantía" }
    : { COTIZACION: "Propuesta de servicio", DIAGNOSTICO: "Diagnóstico de ingreso", ENTREGA: "Acta de entrega" })[documento.tipo] || documento.tipo;
  const filas = [
    ...(d.polarizados || []).map((v) => ({
      descripcion: v.mejoraGarantia ? `Mejora a ${v.material} ${v.porcentaje}` : `Polarizado ${v.material} ${v.porcentaje}`,
      detalle: `${(v.partes || []).join(", ")}${v.mejoraGarantia ? ` · Original: ${v.materialOriginal} ${v.porcentajeOriginal} · Nuevo: ${moneda(v.precioMejora)} · Cobertura: -${moneda(v.valorCoberturaGarantia)}` : ""}`,
      valor: v.valor,
      mejoraGarantia: v.mejoraGarantia,
    })),
    ...(d.ppf || []).map((v) => ({ descripcion: `PPF ${v.referencia}`, detalle: `${v.aplicacion} · ${(v.piezas || []).join(", ")}`, valor: v.valor })),
    ...(d.serviciosAdicionales || []).map((v) => ({ descripcion: v.tipo, detalle: v.detalle, valor: v.valor })),
    ...(d.accesorios || []).map((v) => ({ descripcion: `${v.nombre} ${v.marca}`, detalle: `${v.referencia} · Cantidad: ${v.cantidad}`, valor: v.valor })),
  ];
  return <article className="min-w-0 space-y-6 text-sm leading-relaxed text-slate-700">
    <header className="border-b border-slate-200 pb-5"><p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">{garantia && cotizacion ? "SOLICITUD DE GARANT\u00cdA" : documento.tipo} · {d.codigo}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{titulo}</h1><span className={`rounded-full px-3 py-1 text-xs font-bold ${documento.estado === "FIRMADO" ? "bg-emerald-100 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>{({ FIRMADO: "Firmado", RECHAZADO: "Rechazado", CORRECCION_SOLICITADA: "Corrección solicitada", INVALIDADO: "Versión invalidada" }[documento.estado] || "Pendiente de revisión y firma")}</span></div><p className="mt-2 text-xs text-slate-500">Emitido el {fecha(contenido.emitidoEn)} · Hora de Colombia</p></header>
    <section className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Titular del servicio</p><p className="mt-2 font-bold text-slate-900">{d.cliente.nombre}</p><p>Documento {d.cliente.cedula}</p><p className="break-words text-xs text-slate-500">{d.cliente.correo} · {d.cliente.telefono}</p></div><div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Vehículo</p><p className="mt-2 text-xl font-bold text-slate-900">{d.vehiculo.placa}</p><p>{d.vehiculo.marca} {d.vehiculo.modelo} {d.vehiculo.anio}</p><p className="text-xs text-slate-500">Color: {d.vehiculo.color || "No registrado"}</p></div></section>
    {garantia && <section className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50 p-5"><h2 className="text-lg font-bold text-blue-950">Solicitud de garantía</h2><dl className="grid gap-4 sm:grid-cols-2"><div><dt className="text-xs font-bold text-blue-800">Servicio original</dt><dd className="mt-1 font-semibold">{d.garantia.codigoOrdenOrigen || "Sin servicio original vinculado; pendiente de verificación"}</dd>{d.garantia.fechaOrdenOrigen && <dd className="mt-1 text-xs">Registrado el {fecha(d.garantia.fechaOrdenOrigen)}</dd>}{d.garantia.origenExterno && <dd className="mt-2 whitespace-pre-wrap text-xs">Trabajo anterior declarado: {d.garantia.detalleOrigenExterno || "Sin descripción"}</dd>}</div><div><dt className="text-xs font-bold text-blue-800">Motivo del reclamo</dt><dd className="mt-1 whitespace-pre-wrap break-words">{d.garantia.motivo || "No registrado"}</dd></div></dl><p className="text-sm">{cotizacion ? Number(d.comercial?.totalAcordado || 0) > 0 ? "Tu firma registra la solicitud de garantía y acepta la mejora de material descrita, incluida la diferencia económica indicada. La garantía deberá aprobarse antes de iniciar el trabajo." : "Tu firma registra la solicitud y autoriza la revisión y, si se aprueba la garantía, los trabajos descritos. Este documento no autoriza cobros adicionales." : "Este documento corresponde a la atención por garantía identificada arriba. Confirma únicamente el estado o la entrega que aquí se documenta."}</p></section>}
    {cotizacion ? <section><h2 className="mb-3 text-lg font-bold text-slate-900">{garantia ? "Trabajos y materiales previstos para la atención" : "Servicio y materiales a instalar"}</h2><div className="overflow-hidden rounded-xl border border-slate-200"><table className="w-full text-left"><thead className="bg-slate-900 text-xs text-white"><tr><th className="p-3 font-medium">Descripción y alcance</th>{(!garantia || Number(d.comercial?.totalAcordado || 0) > 0) && <th className="p-3 text-right font-medium">Valor</th>}</tr></thead><tbody>{filas.map((v, i) => <tr key={i} className="border-b border-slate-100"><td className="p-3"><p className="font-semibold text-slate-900">{v.descripcion}</p><p className="text-xs text-slate-500">{v.detalle}</p></td>{(!garantia || Number(d.comercial?.totalAcordado || 0) > 0) && <td className="whitespace-nowrap p-3 text-right">{v.mejoraGarantia ? moneda(v.valor) : garantia ? "Cubierto" : moneda(v.valor)}</td>}</tr>)}</tbody></table><div className="bg-blue-50 p-4 text-right">{!garantia && <p className="text-xs text-slate-500">Descuento aplicado: {moneda(d.comercial?.descuento)}</p>}<p className="mt-1 text-xs font-bold uppercase tracking-wider text-blue-700">{garantia ? "Diferencia a cargo del cliente" : "Total acordado"}</p><p className="text-2xl font-bold text-slate-950">{moneda(d.comercial?.totalAcordado)}</p>{garantia && Number(d.comercial?.totalAcordado || 0) <= 0 && <p className="mt-2 text-xs text-slate-600">Esta atención no genera cobro al cliente.</p>}</div></div></section> : <>
      {c.referenciaCotizacion && <div className="rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="font-bold text-blue-950">Autorizaciones previamente registradas</p><p className="mt-1 text-sm text-blue-900">{garantia ? "La solicitud de esta garant\u00eda" : "La cotizaci\u00f3n de este servicio"} fue firmada el {fecha(c.referenciaCotizacion.fecha)}. Se conserva como antecedente; en esta etapa no se repiten los consentimientos generales.</p></div>}
      {d.recepcion && <section><h2 className="mb-3 text-lg font-bold text-slate-900">Estado del vehículo y pertenencias</h2><dl className="grid gap-3 sm:grid-cols-2">{[["Rayones registrados", d.recepcion.tieneRayones ? d.recepcion.detalleRayones : "Sin rayones declarados"], ["Objetos dentro del vehículo", d.recepcion.dejaObjetos ? d.recepcion.detalleObjetos : "Sin pertenencias declaradas"], ["Estado general y observaciones", d.recepcion.observaciones || "Sin observaciones adicionales"], ["Seguro todo riesgo declarado", { SI: "Sí", NO: "No", SIN_CONFIRMAR: "Sin confirmar" }[d.seguroVehiculo?.estado] || "Sin confirmar"]].map(([label, valor]) => <div key={label} className="rounded-xl border border-slate-200 p-4"><dt className="text-xs font-bold text-slate-500">{label}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-slate-900">{valor}</dd></div>)}</dl></section>}
      {!!documento.fotos?.length && <FotosDiagnostico fotos={documento.fotos} />}
      {c.confirmacion && <section className="rounded-2xl bg-slate-50 p-5"><h2 className="font-bold text-slate-900">Alcance de esta confirmación</h2><p className="mt-2">{c.confirmacion}</p></section>}
    </>}
    {documento.tipo === "ENTREGA" && documento.estado === "FIRMADO" && (documento.firma?.observacionEntrega || documento.firma?.evidenciaEntrega) && (
      <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h2 className="font-bold text-amber-950">Observaciones del cliente al recibir el vehículo</h2>
        {documento.firma.observacionEntrega && <p className="whitespace-pre-wrap break-words">{documento.firma.observacionEntrega}</p>}
        {documento.firma.evidenciaEntrega && <img src={documento.firma.evidenciaEntrega} alt="Evidencia adjunta por el cliente" className="max-h-96 max-w-full rounded border object-contain print:break-inside-avoid" />}
      </section>
    )}
    {cotizacion && plegarCondiciones ? <>
      <details className="rounded-2xl border border-slate-200 bg-slate-50 p-4 print:hidden">
        <summary className="cursor-pointer font-bold text-blue-800">Ver términos y condiciones del servicio</summary>
        <div className="mt-4"><CondicionesServicio condiciones={c} /></div>
      </details>
      <div className="hidden print:block"><CondicionesServicio condiciones={c} /></div>
    </> : <CondicionesServicio condiciones={c} />}
    {documento.estado === "FIRMADO" && documento.firma && <section className="break-inside-avoid rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><h2 className="font-bold text-emerald-900">Aceptación registrada</h2><p className="mt-1">{documento.firma.nombre} · {fecha(documento.firma.fecha)}</p><div className="mt-3"><FirmaDibujada puntos={documento.firma.trazo} /></div><p className="mt-2 text-xs text-emerald-800">Firma vinculada a esta versión del documento y a las confirmaciones expresamente seleccionadas.</p></section>}
    <footer className="border-t border-slate-200 pt-4 text-xs leading-6 text-slate-500"><p>{c.responsable}</p><details className="mt-2"><summary className="cursor-pointer font-semibold">Información del comprobante</summary><p className="break-all">Versión {c.version} · Huella del documento: {documento.huella}</p></details></footer>
  </article>;
}
