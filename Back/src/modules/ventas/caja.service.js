import EgresoCaja from "./egresoCaja.model.js";
import Venta from "./venta.model.js";

const ENTIDADES = {
  TRANSFERENCIA: ["BANCOLOMBIA SANTIAGO", "BANCOLOMBIA RAFAEL", "BANCOLOMBIA AUTOS", "BBVA"],
  DATAFONO: ["BBVA"],
  OTROS: ["SISTECREDITO", "ADDI"],
};
const texto = (value) => String(value || "").trim();
const mayusculas = (value) => texto(value).toUpperCase();
const fechaLimite = (value, fin = false) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const fecha = new Date(`${value}T${fin ? "23:59:59.999" : "00:00:00.000"}-05:00`);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};
const rango = (query = {}) => {
  const desde = fechaLimite(query.desde);
  const hasta = fechaLimite(query.hasta, true);
  if (query.desde && !desde || query.hasta && !hasta || desde && hasta && desde > hasta) throw new Error("Rango de fechas no válido");
  return { ...(desde ? { $gte: desde } : {}), ...(hasta ? { $lte: hasta } : {}) };
};
const validarComprobante = (data = {}) => {
  const imagen = texto(data.comprobanteImagen);
  if (imagen && !/^data:image\/(jpeg|png|webp);base64,/i.test(imagen)) throw new Error("El comprobante debe ser JPG, PNG o WEBP");
  if (imagen.length > 2_200_000) throw new Error("La imagen del comprobante es demasiado grande");
  return imagen;
};
const cuentaMovimiento = (metodo, entidad) => mayusculas(entidad) || (mayusculas(metodo) === "EFECTIVO" ? "EFECTIVO" : mayusculas(metodo) || "SIN DEFINIR");

export const consolidarCaja = (ventas = [], egresos = [], filtroFecha = {}) => {
  const cuentas = new Map();
  const sumar = (cuenta, campo, valor) => {
    const actual = cuentas.get(cuenta) || { cuenta, ingresos: 0, devoluciones: 0, egresos: 0, saldo: 0 };
    actual[campo] += valor;
    actual.saldo = actual.ingresos - actual.devoluciones - actual.egresos;
    cuentas.set(cuenta, actual);
  };
  for (const venta of ventas) {
    const movimientos = venta.pagos || [];
    if (!movimientos.length && venta.estado === "PAGADA") sumar(cuentaMovimiento(venta.metodoPago, ""), "ingresos", Number(venta.total || 0));
    for (const movimiento of movimientos) {
      if ((filtroFecha.$gte && new Date(movimiento.fecha) < filtroFecha.$gte) || (filtroFecha.$lte && new Date(movimiento.fecha) > filtroFecha.$lte)) continue;
      sumar(cuentaMovimiento(movimiento.metodoPago, movimiento.entidadPago), movimiento.tipo === "DEVOLUCION" ? "devoluciones" : "ingresos", Number(movimiento.valor || 0));
    }
  }
  for (const egreso of egresos) if (!egreso.anulado) sumar(cuentaMovimiento(egreso.metodoPago, egreso.entidadPago), "egresos", Number(egreso.valor || 0));
  const consolidado = [...cuentas.values()].sort((a, b) => a.cuenta.localeCompare(b.cuenta, "es"));
  const totales = consolidado.reduce((acc, item) => ({ ingresos: acc.ingresos + item.ingresos, devoluciones: acc.devoluciones + item.devoluciones, egresos: acc.egresos + item.egresos, saldo: acc.saldo + item.saldo }), { ingresos: 0, devoluciones: 0, egresos: 0, saldo: 0 });
  return { consolidado, totales };
};

export const crearEgresoCaja = async (data, user) => {
  const metodoPago = mayusculas(data.metodoPago);
  const entidadPago = mayusculas(data.entidadPago);
  const valor = Math.round(Number(data.valor || 0));
  if (!texto(data.concepto) || !texto(data.categoria)) throw new Error("Complete categoría y concepto del egreso");
  if (!(valor > 0)) throw new Error("Ingrese un valor de egreso válido");
  if (!Object.keys(ENTIDADES).concat("EFECTIVO").includes(metodoPago)) throw new Error("Seleccione el medio de salida");
  if (ENTIDADES[metodoPago] && !ENTIDADES[metodoPago].includes(entidadPago)) throw new Error("Seleccione la cuenta o entidad de salida");
  const fecha = data.fecha ? fechaLimite(data.fecha) : new Date();
  if (!fecha) throw new Error("Fecha del egreso no válida");
  return EgresoCaja.create({
    codigo: `EGR-${Date.now()}`,
    fecha, categoria: mayusculas(data.categoria), concepto: mayusculas(data.concepto),
    beneficiario: mayusculas(data.beneficiario), valor, metodoPago,
    entidadPago: ENTIDADES[metodoPago] ? entidadPago : "",
    referencia: mayusculas(data.referencia), comprobanteImagen: validarComprobante(data),
    comprobanteNombre: texto(data.comprobanteNombre).slice(0, 120),
    creadoPorId: user._id, creadoPorNombre: mayusculas(user.nombre || user.rol),
  });
};

export const obtenerCaja = async (query = {}) => {
  const filtroFecha = rango(query);
  const [ventas, egresos] = await Promise.all([
    Venta.find({ ...(Object.keys(filtroFecha).length ? { $or: [{ "pagos.fecha": filtroFecha }, { fecha: filtroFecha, pagos: { $size: 0 }, estado: "PAGADA" }] } : {}) })
      .select("codigoVenta fecha estado total metodoPago pagos.tipo pagos.valor pagos.metodoPago pagos.entidadPago pagos.fecha").lean(),
    EgresoCaja.find({ ...(Object.keys(filtroFecha).length ? { fecha: filtroFecha } : {}) }).sort({ fecha: -1 }).limit(500).select("-comprobanteImagen").lean(),
  ]);
  const { consolidado, totales } = consolidarCaja(ventas, egresos, filtroFecha);
  return { consolidado, totales, egresos };
};

export const obtenerComprobanteEgreso = async (id) => EgresoCaja.findById(id).select("codigo comprobanteImagen comprobanteNombre").lean();

export const anularEgresoCaja = async (id, motivo, user) => {
  if (texto(motivo).length < 5) throw new Error("Indique el motivo de anulación");
  const egreso = await EgresoCaja.findOneAndUpdate({ _id: id, anulado: false }, { $set: { anulado: true, motivoAnulacion: mayusculas(motivo), anuladoPorNombre: mayusculas(user.nombre || user.rol), fechaAnulacion: new Date() } }, { new: true });
  if (!egreso) throw new Error("Egreso no encontrado o ya anulado");
  return egreso;
};
