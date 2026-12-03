import assert from "node:assert/strict";
import test from "node:test";

import { ACCESORIOS_REQUERIDOS } from "../accesorios/catalogoAccesorios.js";
import { CATEGORIAS_SERVICIO, SERVICIOS_REQUERIDOS } from "./catalogoServicios.js";

const ids = [...SERVICIOS_REQUERIDOS, ...ACCESORIOS_REQUERIDOS].map(([id]) => id);

test("el catalogo solicitado conserva todos los codigos del 026 al 111 sin duplicados", () => {
  assert.equal(ids.length, 86);
  assert.equal(new Set(ids).size, ids.length);
  for (let numero = 26; numero <= 111; numero += 1) {
    assert.ok(ids.includes(`SRV-${String(numero).padStart(3, "0")}`));
  }
});

test("las categorias especiales del asesor estan habilitadas", () => {
  for (const categoria of ["DETAILING", "VINILO", "PDR", "PINTURA", "INSONORIZACIÓN", "CLEAR PLEX", "KEVLAR"]) {
    assert.ok(CATEGORIAS_SERVICIO.includes(categoria));
  }
});
