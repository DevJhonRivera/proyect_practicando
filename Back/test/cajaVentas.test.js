import assert from "node:assert/strict";
import test from "node:test";

import { consolidarCaja } from "../src/modules/ventas/caja.service.js";

test("caja consolida ingresos, devoluciones y egresos por cuenta", () => {
  const ventas = [{ pagos: [
    { tipo: "PAGO", valor: 1000000, metodoPago: "TRANSFERENCIA", entidadPago: "BBVA", fecha: new Date() },
    { tipo: "DEVOLUCION", valor: 100000, metodoPago: "TRANSFERENCIA", entidadPago: "BBVA", fecha: new Date() },
    { tipo: "PAGO", valor: 250000, metodoPago: "EFECTIVO", fecha: new Date() },
  ] }];
  const egresos = [
    { valor: 300000, metodoPago: "TRANSFERENCIA", entidadPago: "BBVA" },
    { valor: 50000, metodoPago: "EFECTIVO" },
    { valor: 999999, metodoPago: "EFECTIVO", anulado: true },
  ];
  const resultado = consolidarCaja(ventas, egresos);
  assert.deepEqual(resultado.totales, { ingresos: 1250000, devoluciones: 100000, egresos: 350000, saldo: 800000 });
  assert.equal(resultado.consolidado.find((item) => item.cuenta === "BBVA").saldo, 600000);
  assert.equal(resultado.consolidado.find((item) => item.cuenta === "EFECTIVO").saldo, 200000);
});
