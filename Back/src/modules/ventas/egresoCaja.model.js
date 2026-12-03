import mongoose from "mongoose";

const egresoCajaSchema = new mongoose.Schema({
  codigo: { type: String, required: true, unique: true, trim: true, uppercase: true },
  fecha: { type: Date, required: true, default: Date.now },
  categoria: { type: String, required: true, trim: true, uppercase: true },
  concepto: { type: String, required: true, trim: true, uppercase: true },
  beneficiario: { type: String, default: "", trim: true, uppercase: true },
  valor: { type: Number, required: true, min: 1 },
  metodoPago: { type: String, enum: ["EFECTIVO", "TRANSFERENCIA", "DATAFONO", "OTROS"], required: true },
  entidadPago: { type: String, default: "", trim: true, uppercase: true },
  referencia: { type: String, default: "", trim: true, uppercase: true },
  comprobanteImagen: { type: String, default: "" },
  comprobanteNombre: { type: String, default: "", trim: true },
  creadoPorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  creadoPorNombre: { type: String, required: true, trim: true, uppercase: true },
  anulado: { type: Boolean, default: false },
  anuladoPorNombre: { type: String, default: "", trim: true, uppercase: true },
  fechaAnulacion: { type: Date, default: null },
  motivoAnulacion: { type: String, default: "", trim: true, uppercase: true },
}, { timestamps: true });

egresoCajaSchema.index({ fecha: -1, entidadPago: 1 });

export default mongoose.model("EgresoCaja", egresoCajaSchema);
