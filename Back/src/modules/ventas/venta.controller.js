import {
  actualizarVenta,
  actualizarEstadoVenta,
  crearVenta,
  obtenerVentaPorId,
  obtenerVentas,
  registrarMovimientoPago,
} from "./venta.service.js";
import { anularEgresoCaja, crearEgresoCaja, obtenerCaja, obtenerComprobanteEgreso } from "./caja.service.js";

export const getCaja = async (req, res) => {
  try { res.json(await obtenerCaja(req.query)); }
  catch (error) { res.status(400).json({ message: error.message }); }
};
export const createEgresoCaja = async (req, res) => {
  try { res.status(201).json(await crearEgresoCaja(req.body, req.user)); }
  catch (error) { res.status(400).json({ message: error.message }); }
};
export const getComprobanteEgreso = async (req, res) => {
  try {
    const egreso = await obtenerComprobanteEgreso(req.params.id);
    if (!egreso) return res.status(404).json({ message: "Egreso no encontrado" });
    res.json(egreso);
  } catch (error) { res.status(400).json({ message: error.message }); }
};
export const cancelEgresoCaja = async (req, res) => {
  try { res.json(await anularEgresoCaja(req.params.id, req.body.motivo, req.user)); }
  catch (error) { res.status(400).json({ message: error.message }); }
};

export const createMovimientoPago = async (req, res) => {
  try {
    res.status(201).json(await registrarMovimientoPago(req.params.id, req.body, req.user));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const createVenta =
  async (req, res) => {
    try {
      const venta =
        await crearVenta(req.body, req.user);

      res.status(201).json(venta);
    } catch (error) {
      res.status(400).json({
        message: error.message,
      });
    }
  };

export const getVentas =
  async (req, res) => {
    try {
      const ventas =
        await obtenerVentas(req.query);

      res.json(ventas);
    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  };

export const getVentaById =
  async (req, res) => {
    try {
      const venta =
        await obtenerVentaPorId(req.params.id);

      if (!venta) {
        return res.status(404).json({
          message: "Venta no encontrada",
        });
      }

      res.json(venta);
    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  };

export const updateVenta =
  async (req, res) => {
    try {
      const venta =
        await actualizarVenta(
          req.params.id,
          req.body,
          req.user
        );

      res.json(venta);
    } catch (error) {
      res.status(400).json({
        message: error.message,
      });
    }
  };

export const updateEstadoVenta =
  async (req, res) => {
    try {
      const venta =
        await actualizarEstadoVenta(
          req.params.id,
          req.body.estado,
          req.user,
          req.body.metodoPago,
          req.body.observacion
        );

      res.json(venta);
    } catch (error) {
      res.status(400).json({
        message: error.message,
      });
    }
  };
