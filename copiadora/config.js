// Lo que cambia en el negocio vive aquí. Lo que diga null sale en la página como "pendiente".
const NEGOCIO = {
  precios: { negro: 3, color: 4 }, // pesos por página
  whatsapp: "9833990675", // 10 dígitos
  cuenta: { clabe: "138580000023453754", banco: "Ualá" },
  // Días de la semana: 0 domingo … 6 sábado. Hora de Mérida.
  // Fuera de este horario el local está cerrado, pero sí se entregan ahí mismo los pedidos por WhatsApp.
  horario: { 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [8, 18] },
  // Días festivos en que el local no abre al público, como "2027-01-01".
  cerrados: [],
};
