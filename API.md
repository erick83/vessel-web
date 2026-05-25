# Vessel CRM API — Agent Reference

API de Vessel CRM para que agentes de IA (y desarrolladores frontend) consuman los endpoints del backend sin friccion.

---

## 1. Base URL

```
http://localhost:8080/api/v1
```

Health check: `GET http://localhost:8080/health` → `{"status":"ok","service":"vessel-api"}`

---

## 2. Autenticacion

### Login de Agente

```bash
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"pedro@demo.com","password":"demo123"}'
```

Respuesta:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440003",
    "tenant_id": "550e8400-e29b-41d4-a716-446655440000",
    "full_name": "Pedro Ramirez",
    "email": "pedro@demo.com",
    "role": "agent",
    "avatar_url": null,
    "is_online": false,
    "max_capacity": 10
  }
}
```

### Refresh Token

```bash
curl -X POST http://localhost:8080/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token":"eyJhbGciOi..."}'
```

### Header para requests autenticados

```
Authorization: Bearer <token>
```

### Login de Superadmin (gestion de plataforma)

```bash
curl -X POST http://localhost:8080/api/v1/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@vesselcrm.com","password":"changeme123"}'
```

El superadmin `system_admin` puede pasar `?tenant_id=<uuid>` en cualquier endpoint para actuar como ese tenant. El `platform_operator` solo gestiona tenants/usuarios, no accede a datos de negocio.

---

## 3. Endpoints del Agente

### 3.1 Agentes

**Listar agentes del tenant:**
```bash
curl http://localhost:8080/api/v1/agents \
  -H "Authorization: Bearer $TOKEN"
# ?page=1&limit=20&status=online|offline
```

**Perfil de un agente:**
```bash
curl http://localhost:8080/api/v1/agents/$AGENT_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Cambiar status online/offline:**
```bash
curl -X PUT http://localhost:8080/api/v1/agents/$AGENT_ID/status \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"is_online":true}'
```

**Leaderboard de ventas:**
```bash
curl http://localhost:8080/api/v1/agents/leaderboard?range=today \
  -H "Authorization: Bearer $TOKEN"
# range: today, 7d, 30d
```

**Capacidad del equipo Round-Robin:**
```bash
curl http://localhost:8080/api/v1/agents/capacity \
  -H "Authorization: Bearer $TOKEN"
```

---

### 3.2 Hilos (Chat Threads)

**Bandeja de chats:**
```bash
curl "http://localhost:8080/api/v1/threads?status=active&page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
# status: active, pending, closed (omitir para todos)
```

**Detalle del hilo (con customer y mensajes):**
```bash
curl http://localhost:8080/api/v1/threads/$THREAD_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Asignar agente a hilo:**
```bash
curl -X PUT http://localhost:8080/api/v1/threads/$THREAD_ID/assign \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"agent_id":"550e8400-...","method":"manual"}'
# method: round_robin (auto-selecciona), manual, transfer
```

**Cambiar estado del hilo:**
```bash
curl -X PUT http://localhost:8080/api/v1/threads/$THREAD_ID/status \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"closed"}'
# status: active, pending, closed
```

**Cambiar prioridad:**
```bash
curl -X PUT http://localhost:8080/api/v1/threads/$THREAD_ID/priority \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"priority":"high"}'
# priority: high, medium, low
```

---

### 3.3 Mensajes

**Historial de mensajes (cursor-based, newest-first):**
```bash
curl "http://localhost:8080/api/v1/threads/$THREAD_ID/messages?limit=50" \
  -H "Authorization: Bearer $TOKEN"
# ?before=2026-05-24T00:00:00Z para paginar hacia atras
```

**Enviar mensaje de texto:**
```bash
curl -X POST http://localhost:8080/api/v1/threads/$THREAD_ID/messages \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"body":"Hola! Como puedo ayudarte?"}'
```

**Enviar carrusel de productos (1-10 productos):**
```bash
curl -X POST http://localhost:8080/api/v1/threads/$THREAD_ID/messages/carousel \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"product_ids":["uuid-prod-1","uuid-prod-2","uuid-prod-3"]}'
```

**Enviar link de pago:**
```bash
curl -X POST http://localhost:8080/api/v1/threads/$THREAD_ID/messages/payment-link \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":150.00,"ref":"ORD-8829"}'
```

---

### 3.4 Catalogo de Productos

**Listar productos:**
```bash
curl "http://localhost:8080/api/v1/catalog/products?search=pastillas&page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
# ?search=term&category_id=uuid&low_stock_only=true
```

**Detalle de producto:**
```bash
curl http://localhost:8080/api/v1/catalog/products/$PRODUCT_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Crear producto:**
```bash
curl -X POST http://localhost:8080/api/v1/catalog/products \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Pastillas de Freno","sku":"BRK-001","price":45.99,"stock":100,"category_id":"uuid-cat"}'
```

**Actualizar producto (parcial):**
```bash
curl -X PUT http://localhost:8080/api/v1/catalog/products/$PRODUCT_ID \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"price":39.99,"stock":85}'
```

**Desactivar producto (soft-delete):**
```bash
curl -X DELETE http://localhost:8080/api/v1/catalog/products/$PRODUCT_ID \
  -H "Authorization: Bearer $TOKEN"
# → 204 No Content
```

**Categorias del tenant:**
```bash
curl http://localhost:8080/api/v1/catalog/categories \
  -H "Authorization: Bearer $TOKEN"
```

**Stats del catalogo:**
```bash
curl http://localhost:8080/api/v1/catalog/stats \
  -H "Authorization: Bearer $TOKEN"
# → {"total_products":45,"active_products":42,"low_stock_products":3,"out_of_stock":1,"total_categories":5}
```

**Actividad del producto:**
```bash
curl "http://localhost:8080/api/v1/catalog/products/$PRODUCT_ID/activity?limit=20" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 3.5 Ordenes

**Listar ordenes:**
```bash
curl "http://localhost:8080/api/v1/orders?status=pending&page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
# status: all, pending, paid (all = sin filtro)
```

**Detalle de orden (con items):**
```bash
curl http://localhost:8080/api/v1/orders/$ORDER_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Crear orden:**
```bash
curl -X POST http://localhost:8080/api/v1/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id":"uuid-customer",
    "thread_id":"uuid-thread",
    "items":[{"product_id":"uuid-prod","qty":2}],
    "notes":"Entrega express"
  }'
```
El order_number se genera automaticamente como `ORD-YYYYMMDD-XXXX`. Tax = 16%.

**Cambiar estado de orden:**
```bash
curl -X PUT http://localhost:8080/api/v1/orders/$ORDER_ID/status \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"processing"}'
# status: processing, cancelled
```

**Trail de auditoria:**
```bash
curl http://localhost:8080/api/v1/orders/$ORDER_ID/audit \
  -H "Authorization: Bearer $TOKEN"
```

**Agregar nota:**
```bash
curl -X POST http://localhost:8080/api/v1/orders/$ORDER_ID/notes \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"note":"Cliente pide factura fiscal"}'
```

---

### 3.6 Pagos

**Crear link de pago:**
```bash
curl -X POST http://localhost:8080/api/v1/payments/links \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id":"uuid-order",
    "method":"c2p",
    "amount":150.00,
    "customer_phone":"+584120000001",
    "bank_code":"0102"
  }'
# method: c2p, binance, transfer, zelle, credit_card
```
Genera `external_ref` (`vsl_XXXX_timestamp`) y `external_url` (`https://pay.vesselcrm.com/{ref}`). Expira en 24h.

**Consultar estado de link:**
```bash
curl http://localhost:8080/api/v1/payments/links/$LINK_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Listar transacciones:**
```bash
curl "http://localhost:8080/api/v1/payments/transactions?status=confirmed&page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
# ?order_id=uuid&status=pending|confirmed|failed|refunded
```

**Simular webhook de pago (dev/test):**
```bash
curl -X POST http://localhost:8080/api/v1/payments/simulate/webhook \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"txn_id":"txn_123","method":"c2p","amount":150.00,"status":"confirmed"}'
# status: confirmed, failed
```

---

### 3.7 Analytics

```bash
# KPI cards
curl "http://localhost:8080/api/v1/analytics/kpis?range=today" \
  -H "Authorization: Bearer $TOKEN"
# range: today, 7d, 30d

# Revenue chart
curl "http://localhost:8080/api/v1/analytics/revenue?range=7d&granularity=day" \
  -H "Authorization: Bearer $TOKEN"
# range: 7d, 30d

# Live activity feed
curl "http://localhost:8080/api/v1/analytics/activity?limit=20" \
  -H "Authorization: Bearer $TOKEN"

# RR team capacity
curl http://localhost:8080/api/v1/analytics/rr-capacity \
  -H "Authorization: Bearer $TOKEN"
```

---

### 3.8 Settings (ERP)

```bash
# Ver config ERP
curl http://localhost:8080/api/v1/settings/erp \
  -H "Authorization: Bearer $TOKEN"

# Configurar ERP
curl -X PUT http://localhost:8080/api/v1/settings/erp \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"erp_type":"saint","server_ip":"192.168.1.10","server_port":8080,"api_key":"pk_xxx","sync_frequency":5}'

# Probar conexion (mock)
curl -X POST http://localhost:8080/api/v1/settings/erp/test \
  -H "Authorization: Bearer $TOKEN"

# Configurar pipelines de sync
curl -X PUT http://localhost:8080/api/v1/settings/erp/pipelines \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"sync_inventory":true,"sync_prices":true,"sync_sales":true}'

# Forzar sync (mock)
curl -X POST http://localhost:8080/api/v1/settings/erp/sync \
  -H "Authorization: Bearer $TOKEN"

# Logs de sync
curl "http://localhost:8080/api/v1/settings/erp/logs?page=1&limit=30" \
  -H "Authorization: Bearer $TOKEN"

# Health del ERP
curl http://localhost:8080/api/v1/settings/erp/health \
  -H "Authorization: Bearer $TOKEN"
```

---

### 3.9 Settings — Configuracion de WhatsApp y Pasarelas

**Solo roles `owner` y `tenant_admin`.**

```bash
# Ver config Meta (WhatsApp)
curl http://localhost:8080/api/v1/settings/meta \
  -H "Authorization: Bearer $TOKEN"

# Actualizar config Meta (tokens se encriptan automaticamente)
curl -X PUT http://localhost:8080/api/v1/settings/meta \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"phone_number_id":"123456789","graph_api_token":"EAAD...","webhook_verify_token":"my_token"}'

# Ver config de pasarela de pago
curl http://localhost:8080/api/v1/settings/payment-gateway/ramblay \
  -H "Authorization: Bearer $TOKEN"
# gateway: ramblay, pagoflash, binance

# Actualizar config de pasarela (api_key/api_secret se encriptan)
curl -X PUT http://localhost:8080/api/v1/settings/payment-gateway/ramblay \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"api_url":"https://api.ramblay.com","api_key":"key_xxx","api_secret":"sec_xxx","is_active":true}'
```

---

## 4. WebSocket

**Conexion:**
```
ws://localhost:8080/ws?token=<jwt>
```

El token se pasa como query param. El servidor valida el JWT y registra la conexion asociada al `user_id` y `tenant_id`.

### Eventos que emite el servidor

| Evento | Payload | Significado |
|--------|---------|-------------|
| `thread:new` | `ChatThread` | Nuevo cliente escribio por WhatsApp y se creo un hilo |
| `message:new` | `ChatMessage` | Llego o se envio un mensaje en un hilo activo |
| `thread:assigned` | `{thread_id, agent_id}` | Un hilo fue asignado a un agente |
| `order:status_changed` | `{order_id, status}` | El estado de una orden cambio |
| `payment:confirmed` | `{order_id, amount, txn_id}` | Un pago fue confirmado por la pasarela |
| `agent:status` | `{agent_id, is_online}` | Un agente del equipo cambio online/offline |
| `erp:sync_complete` | `{records_affected, status}` | Sincronizacion con ERP finalizo |
| `stock:updated` | `{product_id, new_stock}` | Stock de un producto cambio (venta o sync) |

### Ejemplo JavaScript (navegador)

```js
const token = "eyJhbGciOi...";
const ws = new WebSocket(`ws://localhost:8080/ws?token=${token}`);

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  switch (msg.type) {
    case "message:new":
      console.log("Nuevo mensaje en thread", msg.payload.thread_id);
      break;
    case "payment:confirmed":
      console.log("Pago confirmado!", msg.payload);
      break;
  }
};
```

---

## 5. Formato de Respuestas

### Paginacion

Toda lista retorna:
```json
{
  "data": [...],
  "meta": { "page": 1, "limit": 20, "total": 42 }
}
```

- `page`: default 1
- `limit`: default 20, maximo 100
- `total`: total de registros

### Errores

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "email is required"
  }
}
```

Codigos comunes:
- `INVALID_INPUT` (400) — validacion fallida
- `UNAUTHORIZED` (401) — token invalido o expirado
- `FORBIDDEN` (403) — rol sin permisos
- `NOT_FOUND` (404) — recurso no encontrado
- `INTERNAL_ERROR` (500) — error del servidor

### Creacion exitosa

```json
{
  "id": "uuid-del-recurso-creado"
}
```

Status: 201 Created.

---

## 6. Demo Credentials

Al iniciar el servidor con `SEED_DEMO_ENABLED=true`, se siembran estos datos:

| Rol | Email | Password |
|-----|-------|----------|
| owner | carlos@demo.com | demo123 |
| admin | maria@demo.com | demo123 |
| agent | pedro@demo.com | demo123 |
| system_admin | admin@vesselcrm.com | changeme123 |

---

## 7. Roles y Permisos

| Rol | Acceso |
|-----|--------|
| `agent` | Todos los endpoints de negocio: threads, messages, catalog, orders, payments, analytics, settings/erp |
| `admin` | Igual que agent |
| `owner` | Todo lo de agent + `/settings/meta`, `/settings/payment-gateway/*` |
| `tenant_admin` | Todo lo de agent + `/settings/meta`, `/settings/payment-gateway/*` |
| `system_admin` | Todo lo de agent en cualquier tenant via `?tenant_id=` + admin/tenants CRUD + admin/stats |
| `platform_operator` | Solo admin/tenants CRUD + admin/stats. No puede acceder a datos de negocio |

---

## 8. Notas para el Frontend

- **Tenant ID nunca se pasa en la URL.** Viene del JWT. El backend lo inyecta via middleware.
- **Precios en float64 con 2 decimales** (ej. `150.00`, `45.99`). Formatear con `toFixed(2)`.
- **Timestamps en ISO 8601** (`2026-05-24T14:22:00Z`). Parsear con `new Date()`.
- **IDs son UUID v4** (36 caracteres con guiones).
- **Mensajes newest-first:** `GET /threads/:id/messages` retorna los mas recientes primero. Usar `?before=<timestamp>` para paginar hacia atras (scroll infinito).
- **Soft-delete en productos:** `DELETE /catalog/products/:id` solo pone `is_active=false`, no borra el registro. Filtrar con `is_active` en el frontend.
- **El ERP test y ERP sync son mocks** actualmente (retornan datos falsos). Se integraran con daemons reales en la siguiente fase.
- **Los webhooks de pago (`/webhooks/payment/:gateway`) son stubs** — no procesan la logica de confirmacion completa.
