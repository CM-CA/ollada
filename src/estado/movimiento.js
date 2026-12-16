// ¿Ha pedido la persona «reducir movimiento» en su sistema? Se mira en el momento de llamar (no es reactivo):
// quien llama decide qué hace con la respuesta (no deslizar, no fundir un cielo con otro…).
export const sinMovimiento = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
