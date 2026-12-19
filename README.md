# Corralón Salta · Demo

Demo del sistema de gestión (**Sistema VB**) preparada para un **corralón de materiales para la construcción** de Salta.

**Abrir:** https://raveholding.github.io/CorralonSaltaDemo/ → «Acceso del equipo»

| Usuario | PIN | Qué ve |
|---|---|---|
| ADMIN | 1234 | Todo |
| Supervisor | 1111 | Todo menos administración del sistema; autoriza descuentos y excepciones de crédito |
| Mostrador | 0000 | Cobro, caja, cuentas corrientes |
| Vendedor | 2222 | Presupuestos y ventas (descuento manual hasta el tope) |
| Depósito | 3333 | Depósitos, mermas, remitos, hoja de ruta y reposición |

Todo lo cargado es de **ejemplo** (precios, stock, clientes, proveedores) y vive sólo en el navegador de quien prueba.
En **Configuración → Datos de la demo**: «Borrar todo y empezar vacío» o «Volver a los datos de ejemplo».

## Qué cubre cada necesidad del rubro

| Necesidad | Dónde está |
|---|---|
| Presupuestos con validez; conversión directa a venta, remito, factura o pedido | **Presupuestos y mostrador**. Uno vencido se renueva con los precios de hoy antes de cobrar. |
| Listas de precios (contado, transferencia, tarjeta, gremio, mayorista), descuentos por volumen y promos por rubro/marca | Se aplican solas según el cliente; el descuento manual arriba del tope (8 %) exige supervisor y queda en auditoría. |
| Cobro combinado, señas y saldos a favor | Dos medios de pago por venta; **Registrar seña** (entra a la caja) y saldo a favor aplicable a ventas y acopios. |
| Acopio / venta a futuro | **Acopios**: se cobra con el precio congelado y el stock baja recién con cada remito de entrega. |
| Múltiples unidades (m², m³, bolsa, palet, barra, ml, kg) con conversión | Se vende en palet, atado o caja y el sistema convierte a la unidad base (ej. 1 palet = 48 bolsas; 3 cajas = 6,09 m²). |
| Depósitos y ubicaciones, roturas, mermas, fraccionamiento | **Depósitos y mermas**: salón, cubierto, áridos, corralón abierto y secundario, con transferencias entre depósitos. |
| Alertas y punto de reposición, sugerido de compras | **Reposición y compras**: mínimo / reorden / máximo, descuenta lo comprometido en acopios y lo que ya viene en camino; genera las órdenes de compra por proveedor. |
| Devoluciones y envases retornables | Devolución de materiales (buen estado reingresa; dañado va a merma) y saldo de palets/carretes por cliente. |
| Remitos, estados, entregas parciales | **Remitos y hoja de ruta**: Pendiente de carga → En viaje → Entregado / Cancelado. |
| Hoja de ruta por zona y vehículo, control de carga | Agrupa por zona y controla tipo de vehículo (áridos → volcador; hierros → pluma) y kg / m³ contra la capacidad. |
| Cuentas corrientes con límite, bloqueo y recibos | **Cuentas corrientes**: bloqueo automático por límite o comprobante vencido, estado de cuenta, recibos imputados. |
| Cheques propios y de terceros, bancos, retenciones | **Cheques, bancos y pagos**: cartera con alertas de vencimiento, conciliación por importe, retenciones y órdenes de pago a proveedores (incluye endoso). |
| Facturación electrónica, Libro IVA, Ingresos Brutos | Factura electrónica **simulada** (como el resto de las demos); Libro IVA Ventas/Compras e IIBB en **Reportes**. |
| Roles y auditoría | Cinco roles; descuentos, límites, anulaciones y cambios quedan en la auditoría encadenada. |
| Rentabilidad, ABC, ranking de clientes, estado de acopios | **Reportes del corralón**. |

## Límites declarados (no afirmar más que esto)

- **No hay conexión real con ARCA**: la factura electrónica es una simulación rotulada. Los libros de IVA e Ingresos Brutos son **orientativos** (alícuotas de ejemplo, IVA de compras estimado al 21 %): la liquidación real la define el contador **[VERIFICAR]**.
- Las ventas de mostrador descuentan del **depósito principal** de cada producto; las entregas de acopio salen del depósito que se elige en el remito.
- Datos sólo en el navegador (sin nube); sin hardware real (balanza, impresora) probado.
- El pago repartido, Tiendanube, Club y demás módulos del motor base siguen como en las otras demos de Sistema VB.

## Construcción y pruebas

- `index.html` es el sistema ensamblado. `fuente/` tiene los módulos del rubro (`c0`…`c7`) y `build_corralon.py`, que los inyecta en el motor base (`base-vb.html` = `index.html` de [KiniDistribuidoraDemo](https://github.com/raveholding/KiniDistribuidoraDemo); no se incluye acá): `python3 fuente/build_corralon.py fuente/base-vb.html index.html`.
- Regresión con Chromium real: `bash pruebas/run_all.sh` (requiere Playwright). 258 verificaciones: ventas y presupuestos, acopio y logística, stock y reposición, finanzas y reportes, las 31 pantallas a 360 px, y borrar/restituir los datos de ejemplo.

Desarrollado por **VINCULAR BUSINESS** · (387) 4484132 · vincularbusiness@gmail.com · «Tu idea, en buenas manos.»

## V27.64 · estética final de Vincular Business (06/12/2026)
- Negro y naranja como el resto de las demos; Configuración por secciones con **Funciones** que se prenden y apagan. Plan VB Pro (sistema personalizado al rubro). No cambia ninguna función.
- Se aplica con `python3 <AlmacenRAVE>/tools/demos/vb_final.py pro index.html` (idempotente).

## V27.67 · frente de la tienda (06/12/2026)
- Portada de corralón (entrega en obra, precio por cantidad, categorías con íconos, lo más pedido, cómo comprar). Se aplica con `VBF_EXTRA=<AlmacenRAVE>/tools/demos/vb_rubro_corralon.js:<AlmacenRAVE>/fuente/modulos/perfiles/p52-vb-frente.js`.

## V27.74 · listas nuevas, Vender con cantidad y acceso por el logo (19/12/2026)
- **Listas** con el diseño nuevo de Vincular Business: «Filtrar», «Columnas» y «Fecha» al lado del buscador, paginado abajo (filas por página), columnas que se ocultan y se recuerdan, iniciales del nombre y botón de WhatsApp.
- **Vender:** se elige el artículo, el cursor pasa a la cantidad y con Enter vuelve a «Buscar». Con el lector de código suma 1 y sigue.
- **Periféricos y ticket:** «¿Qué querés configurar?» baja hasta la sección elegida e interruptores con su forma (balanza).
- **Para entrar al sistema:** doble clic en el logo de la web o «Acceso del equipo»; lo indica una franja chica abajo en la web (se puede cerrar). Sin claves: se elige el usuario.
- **Sin Centro Inteligente** en la demo (es del plan Pro y Total). «Menú y web» con Menú público y Legal.
- Se aplica sobre el `index.html` publicado con `python3 tools/vb_v2.py index.html` (kit en `tools/vb2_kit.js`, armado desde la fuente de AlmacenRAVE).
