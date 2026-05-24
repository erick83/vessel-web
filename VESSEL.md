Aquí tienes el documento maestro completo con el nombre oficial de **Vessel CRM** en formato Markdown, listo para que lo copies y pegues directamente en tu editor de texto, VS Code u Obsidian.

```markdown
# Plan de Proyecto: Vessel CRM
## Arquitectura Técnica, Casos de Uso e Implementación de Negocio

---

## 1. Casos de Uso de Vessel CRM

### Caso de Uso 1: Venta Asistida en Tienda de Repuestos de Vehículos (Ej. "Repuestos Multimarca 123")
* **El Dolor:** El cliente escribe por WhatsApp preguntando por una pieza (*"pastilla de freno Corolla 2015"*). El vendedor debe dejar el chat, abrir el sistema Saint ERP local en la PC de la tienda, verificar si hay stock, regresar al chat, cotizar, esperar que el cliente pague, pedirle captura, verificar la cuenta bancaria del dueño y finalmente despachar. Esto genera cuellos de botella y pérdida de ventas.
* **La Solución con Vessel CRM:** El vendedor atiende al cliente desde una bandeja unificada. Busca el producto directamente en un panel lateral de Vessel CRM (conectado al ERP local a través de la nube). Selecciona la pieza, la agrega al carrito y genera un enlace de pago de forma inmediata. Al confirmarse el cobro automático por Pago Móvil, Vessel CRM muestra una alerta verde en la interfaz del vendedor, quien procesa el despacho de inmediato.

### Caso de Uso 2: Coordinación Multiagente en E-commerce de Cosméticos/Moda
* **El Dolor:** El negocio cuenta con una sola cuenta de WhatsApp Business para atender 500 chats al día. Los vendedores se chocan respondiendo a los mismos clientes, no hay control ni trazabilidad de quién cerró la venta, y el inventario del depósito no coincide con lo que se ofrece en tiempo real por el chat.
* **La Solución con Vessel CRM:** Los chats entrantes se distribuyen de forma equitativa entre los agentes disponibles utilizando reglas automatizadas de **Round-Robin**. Cada vendedor tiene asignado su propio hilo de chat sin interferencias. El catálogo de productos está unificado; si un vendedor reserva una prenda en el chat, el inventario global se reduce temporalmente en tiempo real para evitar la sobreventa.

---

## 2. Flujo de Trabajo (Workflow) Comercial y Técnico

El siguiente diagrama detalla el ciclo de vida de un mensaje y el procesamiento de una orden desde el cliente hacia el backend de Vessel CRM, la sincronización con bases de datos y la pasarela de pagos.

```text
 [ Cliente ]                              [ Backend de Vessel (Go) ]                [ Agente (Svelte) ]
      │                                                │                                       │
      │ ─── 1. Envía mensaje por WhatsApp ───────────► │                                       │
      │                                                │ ─── 2. Actualiza sesión en Redis ───► │
      │                                                │ ─── 3. Transmite vía WebSockets ────► │
      │                                                │                                       │ [ Recibe chat ]
      │                                                │                                       │       │
      │                                                │ ◄── 4. Consulta Catálogo de ERP ──────│ ◄─────┘
      │                                                │                                       │
      │ ◄── 5. Recibe Carrusel/Lista Interactiva ───── │ ◄── 6. Envía Plantilla de Producto ───│
      │                                                │                                       │
      │ ─── 7. Confirma orden de compra ─────────────► │                                       │
      │                                                │ ◄── 8. Haz clic en "Crear Orden" ─────│
      │                                                │                                       │
      │ ◄── 9. Recibe Enlace Dinámico de Pago ──────── │ ─── 10. Genera Link de Pago (API) ──► │
      │                                                │                                       │
      │ ─── 11. Ejecuta Pago Móvil C2P / Binance ────► [ Pasarela de Pagos ]                   │
      │                                                      │                                 │
      │                                                      │ 12. Webhook: Pago Exitoso       │
      │                                                      └───────────────────────────────► │ [ Alerta Verde ]
      │                                                                                        │ (Venta Cerrada)

```

### Detalle de los Pasos:

1. **Entrada de Mensaje:** El cliente inicia la conversación. Meta envía un webhook HTTPS (JSON) al servidor central.
2. **Orquestación en Tiempo Real:** El backend en Go recibe el payload, actualiza el estado del chat en **Redis** para asegurar una latencia de milisegundos y transmite el evento al frontend del agente asignado mediante **WebSockets**.
3. **Consulta y Cotización:** El agente atiende la consulta. Desde la interfaz de Vessel CRM, busca el artículo. El backend consulta la caché de inventario unificada (sincronizada periódicamente con el ERP del comercio).
4. **Despliegue de Elementos Interactivos:** En lugar de enviar texto plano, Vessel CRM permite al agente enviar un **Carrusel de WhatsApp** o un **Mensaje de Lista** con botones interactivos nativos de Meta.
5. **Generación de Orden y Checkout:** El cliente confirma la compra. El agente hace clic en *"Crear Orden"* dentro de la plataforma. El backend se conecta vía API a un agregador de pagos (ej. Ramblay o PagoFlash) y genera un link de pago dinámico.
6. **Validación de Pago Móvil:** El cliente abre el link y procesa el Pago Móvil C2P o Binance Pay. Al confirmarse el pago, la pasarela emite un webhook al backend, el cual cambia instantáneamente el estado en la bandeja del agente a *"Venta Cerrada"* y envía un mensaje automático de confirmación de despacho al cliente.

---

## 3. Arquitectura y Elección Tecnológica

| Componente | Tecnología Seleccionada | Justificación Técnica y Ventajas Competitivas |
| --- | --- | --- |
| **Frontend** | **Svelte** o React | Svelte compila a código JS nativo ultra-liviano sin usar Virtual DOM. En entornos Pyme, donde las computadoras suelen ser de bajos recursos, una SPA de mensajería con bajo consumo de memoria RAM es una gran ventaja. Usa WebSockets (`Socket.io`) para actualización en tiempo real. |
| **Backend** | **Go (Golang)** | Óptimo para manejar alta concurrencia de webhooks de Meta. Extremadamente eficiente en memoria. Permite levantar miles de *goroutines* nativas para procesar mensajes entrantes sin saturar el servidor VPS. |
| **Base de Datos** | **PostgreSQL** | Motor relacional robusto para datos estructurados multi-tenant (cuentas de vendedores, configuraciones de clientes, historial de órdenes de venta, auditoría). |
| **Caché y Mensajería** | **Redis** | Base de datos en memoria para almacenar sesiones de chat activas, caché del catálogo rápido y colas de mensajes salientes, mitigando micro-cortes de la API de Meta. |
| **Sincronizador Local** | **C# / Go (Binary)** | **Módulo Daemon (Windows Connector):** Agente liviano instalado como servicio de Windows en los servidores locales de los comercios. Consulta bases de datos SQL Server (Saint/Profit) cada 5 minutos y envía solo deltas de stock/precios vía API HTTPS al SaaS. |

### Integración de WhatsApp: Meta Cloud API Oficial

> ⚠️ **Advertencia Crítica:** No construir este SaaS utilizando librerías basadas en ingeniería inversa (como *Baileys* o *WhatsApp-web.js*). Aunque no requieren verificación inicial, Meta banea sistemáticamente estos números por simulación no autorizada. Para un modelo B2B SaaS, que un cliente pierda su número de atención principal implica la rescisión del contrato.

#### Gestión del Costo de Mensajería:

* WhatsApp cobra por ventanas de conversación de 24 horas.
* Las primeras **1,000 conversaciones** de servicio mensuales de cada cliente son gratuitas.
* Se deben priorizar flujos de tipo **Inbound** (clientes escaneando códigos QR en tiendas físicas o enlaces en redes sociales). Esto garantiza que el 90% de los chats operen bajo el esquema de *Conversaciones de Servicio*, reduciendo los costos operativos al mínimo.

---

## 4. Plan de Implementación (Cronograma MVP)

```
[Mes 1: Core Mensajería] ──► [Mes 2: Catálogo y Pagos] ──► [Mes 3: Conector Windows] ──► [Mes 4: Piloto y Lanzamiento]

```

### Mes 1: Core de Mensajería e Infraestructura Básica

* [ ] Diseño de la arquitectura de la base de datos multi-tenant en PostgreSQL.
* [ ] Desarrollo del servicio backend en Go para recibir y enviar mensajes utilizando la API oficial de Meta.
* [ ] Estructuración de la interfaz web para la bandeja compartida multiagente en Svelte.
* [ ] Integration de Redis para la gestión de estados y persistencia temporal de chats activos en tiempo real.

### Mes 2: Módulo Comercial y Checkout Integrado

* [ ] Creación del módulo de catálogo de productos e importación masiva mediante archivos Excel.
* [ ] Implementación de constructores de plantillas interactivas, carruseles de productos y mensajes de lista para WhatsApp.
* [ ] Integración vía API con pasarelas de pago locales (Ramblay, PagoFlash) para la emisión automatizada de enlaces dinámicos de cobro.

### Mes 3: Agente de Sincronización ERP (Edge Connector)

* [ ] Desarrollo del daemon local en Go/C# optimizado para sistemas Windows.
* [ ] Implementación de queries de extracción eficientes para SQL Server (Saint Enterprise / Profit Plus).
* [ ] Configuración del sistema de reintentos y almacenamiento local temporal ante caídas de internet en el comercio físico.

### Mes 4: Fase Beta y Lanzamiento al Mercado

* [ ] Despliegue de entorno de producción y monitoreo.
* [ ] Fase piloto controlada con 3 comercios reales (ej. tiendas de repuestos automotrices).
* [ ] Optimización de UX/UI basada en las interacciones diarias de los operadores en caja.
* [ ] Lanzamiento comercial oficial como **Vessel CRM**.

---

## 5. Plan de Negocio y Estrategia de Ventas (Go-To-Market)

### Estructura de Costos del SaaS (Modelo de Suscripción)

Los planes están escalados según el volumen de usuarios/agentes y la complejidad de las integraciones:

* **Plan Essentials ($29 USD/mes):**
* Diseñado para tiendas pequeñas/Pymes locales.
* Incluye hasta 3 agentes de venta.
* Bandeja unificada y catálogo gestionado manualmente (carga por Excel o panel web).


* **Plan Growth ($59 USD/mes):**
* Para comercios medianos en crecimiento.
* Incluye hasta 6 agentes de venta.
* Integración automatizada con pasarelas de pago y enlaces de cobro dinámicos.
* Soporte técnico estándar.


* **Plan Pro ($119 USD/mes):**
* Diseñado para distribuidores y operaciones consolidadas.
* Agentes ilimitados.
* Sincronización automatizada en tiempo real con Saint ERP o Profit Plus (Daemon de Windows).
* Módulo de reportería avanzada de rendimiento y productividad por vendedor.



### Sostenibilidad Financiera del SaaS

Para medir la viabilidad económica y el valor a largo plazo de los clientes adquiridos, Vessel CRM se rige bajo la métrica del **Valor de Vida del Cliente (LTV)**:

$$\text{LTV} = \frac{\text{ARPU}}{\text{Churn Rate}}$$

Donde:

* **ARPU** (*Average Revenue Per User*): El ingreso promedio mensual que genera cada comercio suscrito.
* **Churn Rate**: El porcentaje de deserción o cancelación mensual de suscriptores.

Al acoplar el núcleo de software al inventario físico de las empresas y sus sistemas de facturación local, Vessel CRM se convierte en una herramienta **misión crítica** para la operación diaria del negocio. Esto permite proyectar y mantener un *Churn Rate* inferior al **2% mensual**, lo que maximiza el valor retenido por cada cliente en el largo plazo.

### Estrategia de Ventas (Go-To-Market) Regional

1. **Venta Indirecta a través de Canales Integradores de Software:**
El mercado de software de gestión comercial en la región está altamente atomizado y es controlado por los "Canales de Saint / Profit" (consultores de sistemas independientes que venden, configuran e instalan estos sistemas en las tiendas).
* *La Estrategia:* Crear un programa de aliados comerciales de Vessel CRM. Ofrecer una comisión recurrente del **15% de la suscripción mensual** por cada cliente que refieran e implementen. Esto les permite vender un módulo adicional de valor agregado ("WhatsApp conectado a su ERP") que sus clientes demandan activamente, sin necesidad de invertir en desarrollo propio.


2. **Estrategia Inbound-led-outbound (Auditoría de Conversión en WhatsApp):**
Identificar prospectos de tamaño mediano (ej. en Instagram) que comercialicen productos de alta rotación (repuestos, tecnología, calzado).
* *La Estrategia:* Realizar una compra simulada (*Mystery Shopping*) a través de su canal de WhatsApp actual para medir tiempos de respuesta y fricción en la experiencia de usuario. Presentar un reporte directo de diagnóstico: *"Hola, su equipo tardó 45 minutos en responder y la cotización se envió en texto plano de difícil lectura. Con Vessel CRM, sus vendedores pueden cotizar visualmente en 10 segundos directo desde su inventario. Iniciemos una prueba gratuita de 14 días"*.


3. **Apalancamiento en Hubs de Innovación Locales:**
Establecer presencia en espacios de co-working tecnológicos y centros de desarrollo locales (como *Wave Tech Hub*). Estos ecosistemas no solo mitigan problemas de infraestructura (garantizando conectividad simétrica y energía eléctrica continua), sino que actúan como plataformas de networking para conectar de forma directa con redes de inversión corporativa y empresas de consumo masivo que buscan optimización digital en sus canales de distribución.

---

## 6. Manejo de Objeciones Comerciales

### Objeción: "Ya usamos WhatsApp Web y nos funciona bien"

| Argumento del Cliente | Realidad Operativa (El Riesgo Oculto) | El Contra-argumento de Vessel CRM |
| --- | --- | --- |
| **"Es gratis y ya lo sabemos usar."** | Alto riesgo de baneo por parte de Meta si se usan extensiones no oficiales o si se responde masivamente con texto plano idéntico. | *"WhatsApp Web es para uso personal. Si Meta detecta automatizaciones no oficiales o reportes de spam, bloquea el número. Perder tu línea comercial principal te costará miles de dólares. Con Vessel CRM usas la API Oficial de Meta: 100% legal, estable y con cero riesgo de baneo."* |
| **"Mis vendedores se entienden entre ellos en la pantalla."** | Falta de control, métricas de respuesta y trazabilidad. Los chats se pisan entre agentes y no hay histórico claro de cierres. | *"Si un cliente escribe, ¿quién responde primero? ¿Cómo mides cuánto tarda cada vendedor o cuántos chats dejan 'en visto'? Con Vessel CRM los chats se asignan automáticamente por Round-Robin. Tienes reportes de rendimiento y si un vendedor se va, el cliente y el historial se quedan a salvo en tu empresa."* |
| **"Ellos revisan el sistema de escritorio rápido."** | Pérdida de ventas en caliente debido a la fricción de cambiar entre pantallas (doble carga de datos) y demoras de consulta. | *"Cada segundo cuenta. Mientras tu vendedor minimiza el chat, abre Saint, busca el stock y vuelve a WhatsApp, la competencia ya le respondió. Vessel CRM integra el inventario de Saint directamente en un panel lateral del chat: cotizas, vendes y generas el link de pago en 15 segundos sin cambiar de ventana."* |
| **"Nos mandan la captura del Pago Móvil y listo."** | Cuello de botella en la caja y riesgo de fraude con capturas falsas. El dueño debe verificar su cuenta constantemente. | *"Validar pagos manuales quita tiempo y frena el despacho. Con Vessel CRM el cliente paga a través de la pasarela local incorporada; el sistema verifica el banco en milisegundos y le muestra una alerta verde al vendedor en pantalla confirmando el dinero. Despachas de inmediato sin que el dueño deba enviar capturas."* |

```

```