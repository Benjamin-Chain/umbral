// Lo que el visitante cambia (parámetros, pausas y tipificación) queda en su navegador.
const CLAVE = 'umbral:v1'

export const VACIO = { params: {}, paused: {}, statuses: {} }

export function cargar() {
  try {
    const guardado = localStorage.getItem(CLAVE)
    return guardado ? { ...VACIO, ...JSON.parse(guardado) } : VACIO
  } catch {
    return VACIO
  }
}

export function guardar(estado) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(estado))
  } catch {
    /* sin almacenamiento: los cambios valen solo para esta visita */
  }
}
