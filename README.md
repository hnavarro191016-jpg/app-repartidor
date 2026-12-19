# App Repartidor — Vending BAM

Aplicación web móvil para repartidores de máquinas vending:

- **Inicio de sesión por operador** (`Administrador`, `Hugo`, `Cesar`, `Fede`, `Angel`) con aislamiento por ruta.
- **Armar Pedido y envío por WhatsApp** (solo paquetes y piezas, sin precios en el mensaje al comprador).
- **Confirmación de Entregas** con descarte rápido de faltantes y ajuste de cantidades parciales para cálculo de costo real.
- **Captura de Ventas** separada en **Billete** y **Moneda**, con alta rápida de sucursales.
- **Módulo de Gastos** (Sueldo, Gasolina, Mantenimiento y Otros).
- **Control Semanal (Sábado a Viernes)** estilo hoja de cálculo, diagramas visuales, envío por WhatsApp al jefe, exportación de imagen PNG y descarga a Excel (`.csv`).

## Despliegue en Vercel

1. Sube este repositorio a GitHub.
2. En [vercel.com](https://vercel.com), haz clic en **Add New → Project** e importa el repositorio.
3. Framework Preset: **Next.js** (automático). No requiere variables de entorno.
4. Haz clic en **Deploy**.
