// Cola pequeña para las miniaturas: desplazarse deprisa no debe iniciar una
// decodificación por cada tarjeta que cruza la pantalla.
export function colaImagenes(limite=2) {
  const pendientes = new Set();
  let activas = 0;
  function avanzar() {
    while (activas < limite && pendientes.size) {
      const trabajo = pendientes.values().next().value;
      pendientes.delete(trabajo);
      activas++;
      // Una tarea fallida no debe impedir que las demás se ejecuten.
      Promise.resolve().then(trabajo).catch(()=>{}).finally(()=>{
        activas--;
        avanzar();
      });
    }
  }
  return trabajo => {
    pendientes.add(trabajo);
    avanzar();
    return () => pendientes.delete(trabajo);
  };
}
