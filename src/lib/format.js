const corta = new Intl.DateTimeFormat('es-UY', { day: 'numeric', month: 'short' })
const larga = new Intl.DateTimeFormat('es-UY', { weekday: 'long', day: 'numeric', month: 'long' })
const mes = new Intl.DateTimeFormat('es-UY', { month: 'short' })

export const fecha = (d) => corta.format(d).replace('.', '')
export const fechaLarga = (d) => {
  const texto = larga.format(d)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
export const nombreMes = (d) => mes.format(d).replace('.', '')

export function numero(valor, decimales = 0) {
  return new Intl.NumberFormat('es-UY', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(valor)
}

// Valor con la unidad del monitor: "7,0 %", "820 ms", "1.240".
export function valor(v, monitor, decimales = monitor.decimals) {
  const n = numero(v, decimales)
  return monitor.unit ? `${n} ${monitor.unit}` : n
}

export const porcentaje = (x) => (x == null ? 'Sin datos' : `${Math.round(x * 100)} %`)

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
