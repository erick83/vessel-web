# API.md — Vessel CRM Backend (v1.0 MVP)

API de referencia del backend Go. Documenta la implementacion actual: entidades, base de datos, endpoints REST, WebSockets, autenticacion multi-tenant y flujos de negocio.

---

## 1. Stack Tecnologico

| Componente | Libreria |
|-----------|---------|
| Router HTTP | `gin` |
| PostgreSQL | `pgx/v5` (pool) |
| Redis | `go-redis/v9` |
| Migraciones | `golang-migrate/v4` |
| JWT | `golang-jwt/jwt/v5` |
| WebSocket | `nhooyr.io/websocket` |
| Validacion | `go-playground/validator` + gin binding |
| Logging | `slog` (stdlib) |
| Config | `viper` (.env) |
| Crypto | `crypto/aes` + `crypto/cipher` (AES-256-GCM) |

---

## 2. Arquitectura Multi-Tenant

### 2.1 Tenant ID
- El `tenant_id` se extrae del JWT del usuario. **Nunca** se pasa en la URL para endpoints regulares.
- Los `system_admin` pueden pasar `?tenant_id=<uuid>` en cualquier endpoint protegido para actuar en nombre de un tenant.
- Los `platform_operator` tienen acceso denegado (403) a datos de tenant.

### 2.2 Roles

| Ambito | Rol | Descripcion |
|--------|-----|-------------|
| **Plataforma** | `system_admin` | Acceso total a toda la plataforma y todos los tenants |
| **Plataforma** | `platform_operator` | Solo gestion de tenants/usuarios (no accede a datos de negocio) |
| **Tenant** | `owner` | Dueño del tenant, acceso total a settings y datos |
| **Tenant** | `tenant_admin` | Admin del tenant, puede configurar Meta/pasarelas (migracion 002) |
| **Tenant** | `admin` | Admin operativo del tenant |
| **Tenant** | `agent` | Agente de ventas, acceso a bandeja, catalogo, ordenes |

### 2.3 Credenciales por Tenant (Encriptadas)
- `tenant_meta_configs`: Config de WhatsApp/Meta (`waba_id`, `graph_api_token` se almacenan encriptados AES-256-GCM como BYTEA; `webhook_verify_token` y `phone_number_id` en texto plano para lookup).
- `tenant_payment_gateway_configs`: Credenciales de pasarelas (`api_key`, `api_secret` encriptados BYTEA).

---

## 3. Esquema de Base de Datos

### 3.1 Migraciones

| Version | Archivo | Contenido |
|---------|---------|-----------|
| 000001 | `migrations/000001_init_schema.up.sql` | Schema base: tenants, users, customers, chat_threads, chat_messages, products, product_categories, orders, order_items, order_audit_log, payment_links, payment_transactions, erp_connections, erp_sync_logs, agent_assignments + extensiones pg_trgm y pgcrypto |
| 000002 | `migrations/000002_tenant_configs.up.sql` | tenant_meta_configs, tenant_payment_gateway_configs, ALTER users_role_check para incluir `tenant_admin` |
| 000003 | `migrations/000003_platform_admins.up.sql` | platform_admins table |
| 000004 | `migrations/000004_add_customer_fields.up.sql` | ALTER customers: add document_id (VARCHAR), address (TEXT) |

### 3.2 Tablas Principales

#### Identity
| Tabla | Campos clave |
|-------|-------------|
| `tenants` | id, business_name, plan (essentials/growth/pro), phone |
| `users` | id, tenant_id, full_name, email, password_hash (bcrypt), role (owner/tenant_admin/admin/agent), avatar_url, is_online, max_capacity |
| `customers` | id, tenant_id, full_name, phone, document_id (VARCHAR), address (TEXT), tags (TEXT[]), notes |
| `platform_admins` | id, email, password_hash (bcrypt), full_name, role (system_admin/platform_operator) |

#### Messaging
| Tabla | Campos clave |
|-------|-------------|
| `chat_threads` | id, tenant_id, customer_id, assigned_to, status (active/pending/closed), priority (high/medium/low), last_message, unread_count |
| `chat_messages` | id, tenant_id, thread_id, sender_type (customer/agent/system), sender_id, message_type (text/carousel/payment_link/interactive/image/template), body, payload (JSONB) |

#### Catalog
| Tabla | Campos clave |
|-------|-------------|
| `product_categories` | id, tenant_id, name, description |
| `products` | id, tenant_id, category_id, name, sku, price, cost, stock, low_stock_threshold, image_url, is_active, erp_last_sync_at |

#### Orders
| Tabla | Campos clave |
|-------|-------------|
| `orders` | id, tenant_id, order_number (generado), customer_id, thread_id, created_by, status (pending/processing/paid/cancelled), subtotal, tax (16%), total, currency |
| `order_items` | id, order_id, product_id, product_name, product_sku, quantity, unit_price, total_price |
| `order_audit_log` | id, order_id, event_type, title, description, performed_by, metadata (JSONB) |

#### Payments
| Tabla | Campos clave |
|-------|-------------|
| `payment_links` | id, tenant_id, order_id, method (c2p/binance/transfer/zelle/credit_card), amount, external_ref (vsl_XXXX_timestamp), external_url, status (pending/sent/paid/expired/failed), expires_at |
| `payment_transactions` | id, payment_link_id, tenant_id, order_id, gateway, gateway_txn_id, method, amount, status (pending/confirmed/failed/refunded), raw_webhook (JSONB), confirmed_at |

#### Settings
| Tabla | Campos clave |
|-------|-------------|
| `erp_connections` | id, tenant_id (UNIQUE), erp_type (saint/profit/custom_sql), api_key, server_ip, server_port, sync_frequency, sync_inventory/prices/customers/sales (bool), is_connected |
| `erp_sync_logs` | id, tenant_id, erp_connection_id, event_type, status, title, records_affected |
| `agent_assignments` | id, tenant_id, user_id, thread_id (UNIQUE), assignment_method (round_robin/manual/transfer), released_at |
| `tenant_meta_configs` | id, tenant_id (UNIQUE), waba_id (BYTEA encriptado), phone_number_id, graph_api_token (BYTEA encriptado), webhook_verify_token |
| `tenant_payment_gateway_configs` | id, tenant_id, gateway (ramblay/pagoflash/binance), api_url, api_key (BYTEA encriptado), api_secret (BYTEA encriptado) |

---

## 4. Autenticacion

### 4.1 Login de Agente/Usuario de Tenant
```
POST /api/v1/auth/login
Content-Type: application/json

Request:  { "email": "agent@demo.com", "password": "demo123" }
Response: { "token": "eyJ...", "refresh_token": "eyJ...", "user": { "id": "...", "full_name": "...", "email": "...", "role": "agent", "tenant_id": "...", "avatar_url": "...", "is_online": false, "max_capacity": 10 } }
```

### 4.2 Refresh de Token de Agente
```
POST /api/v1/auth/refresh
Request:  { "refresh_token": "eyJ..." }
Response: { "token": "eyJ...", "refresh_token": "eyJ..." }
```

### 4.3 Login de Platform Admin
```
POST /api/v1/admin/login
Request:  { "email": "admin@vesselcrm.com", "password": "changeme123" }
Response: { "token": "eyJ...", "refresh_token": "eyJ...", "admin": { "id": "...", "email": "...", "full_name": "...", "role": "system_admin" } }
```

### 4.4 Refresh de Platform Admin
```
POST /api/v1/admin/refresh
Request:  { "refresh_token": "eyJ..." }
Response: { "token": "eyJ...", "refresh_token": "eyJ..." }
```

### 4.5 Uso del Token
Todos los endpoints protegidos requieren header:
```
Authorization: Bearer <token>
```

---

## 5. Endpoints REST

**Convenciones:**
- Base path: `/api/v1`
- Paginacion: `{ "data": [...], "meta": { "page": int, "limit": int, "total": int } }`
- Errores: `{ "error": { "code": "STRING", "message": "..." } }`
- IDs: UUID v4
- Timestamps: ISO 8601

### 5.1 Identity — Agents

| Method | Path | Auth | Query Params | Descripcion |
|--------|------|------|-------------|-------------|
| `GET` | `/agents` | Agent JWT | `?page=1&limit=20&status=online\|offline` | Lista agentes del tenant (paginated) |
| `GET` | `/agents/:id` | Agent JWT | — | Perfil de un agente |
| `PUT` | `/agents/:id/status` | Agent JWT | — | `{ "is_online": true }` — toggle online/offline |
| `GET` | `/agents/leaderboard` | Agent JWT | `?range=today\|7d\|30d` | Ranking de ventas por agente |
| `GET` | `/agents/capacity` | Agent JWT | — | Capacidad del equipo (chats actuales vs max) |

### 5.2 Customers

| Method | Path | Auth | Query/Body | Descripcion |
|--------|------|------|-----------|-------------|
| `GET` | `/customers` | Agent JWT | `?page=1&limit=20&search=nombre%20o%20telefono` | Lista customers del tenant (busqueda por nombre/telefono) |
| `GET` | `/customers/:id` | Agent JWT | — | Detalle del customer (incluye document_id, address) |
| `PUT` | `/customers/:id` | Agent JWT | `{ "full_name": "...", "phone": "...", "document_id": "V-12345678", "address": "...", "tags": [...], "notes": "..." }` (parcial) | Actualizar datos del customer |

### 5.3 Messaging — Threads & Messages

| Method | Path | Auth | Query/Body | Descripcion |
|--------|------|------|-----------|-------------|
| `GET` | `/threads` | Agent JWT | `?page=1&limit=20&status=active\|pending\|closed` | Bandeja de chats |
| `GET` | `/threads/:id` | Agent JWT | — | Detalle del hilo (con customer, assigned_agent, messages) |
| `PUT` | `/threads/:id/assign` | Agent JWT | `{ "agent_id": "uuid", "method": "round_robin\|manual\|transfer" }` | Asignar agente. Si method=round_robin, auto-selecciona. Emite WS `thread:assigned` |
| `PUT` | `/threads/:id/status` | Agent JWT | `{ "status": "active\|pending\|closed" }` | Cambiar estado |
| `PUT` | `/threads/:id/priority` | Agent JWT | `{ "priority": "high\|medium\|low" }` | Cambiar prioridad |
| `GET` | `/threads/:id/messages` | Agent JWT | `?before=2026-05-24T00:00:00Z&limit=50` | Historial (cursor-based, newest-first) |
| `POST` | `/threads/:id/messages` | Agent JWT | `{ "body": "Hola!" }` | Enviar texto. Emite WS `message:new` |
| `POST` | `/threads/:id/messages/carousel` | Agent JWT | `{ "product_ids": ["uuid1", "uuid2"] }` (1-10) | Enviar carrusel de productos. Emite WS `message:new` |
| `POST` | `/threads/:id/messages/payment-link` | Agent JWT | `{ "amount": 150.00, "ref": "ORD-123" }` | Enviar link de pago. Emite WS `message:new` |

### 5.4 Catalog — Products

| Method | Path | Auth | Query/Body | Descripcion |
|--------|------|------|-----------|-------------|
| `GET` | `/catalog/products` | Agent JWT | `?page=1&limit=20&search=term&category_id=uuid&low_stock_only=true` | Lista productos |
| `GET` | `/catalog/products/:id` | Agent JWT | — | Detalle del producto |
| `POST` | `/catalog/products` | Agent JWT | `{ "name": "...", "sku": "...", "price": 99.99, "stock": 50, "category_id": "uuid", "image_url": "...", "description": "..." }` | Crear producto |
| `PUT` | `/catalog/products/:id` | Agent JWT | `{ "name": "...", "price": 89.99, ... }` (parcial) | Actualizar producto |
| `DELETE` | `/catalog/products/:id` | Agent JWT | — | Soft-delete (is_active=false), 204 |
| `POST` | `/catalog/import` | Agent JWT | — | **Stub** — retorna `{ "imported": 0, "errors": [] }` |
| `GET` | `/catalog/categories` | Agent JWT | — | Lista categorias del tenant |
| `GET` | `/catalog/stats` | Agent JWT | — | `{ total_products, active_products, low_stock_products, out_of_stock, total_categories }` |
| `GET` | `/catalog/products/:id/activity` | Agent JWT | `?limit=20` | Timeline de actividad del producto |

### 5.5 Orders

| Method | Path | Auth | Body | Descripcion |
|--------|------|------|------|-------------|
| `GET` | `/orders` | Agent JWT | `?page=1&limit=20&status=all\|pending\|paid&search=ORD-` | Lista ordenes |
| `GET` | `/orders/:id` | Agent JWT | — | Detalle con items |
| `POST` | `/orders` | Agent JWT | `{ "customer_id": "uuid", "thread_id": "uuid", "items": [{ "product_id": "uuid", "qty": 2 }], "notes": "..." }` | Crear orden. Genera order_number (ORD-YYYYMMDD-XXXX), calcula subtotal+tax(16%)+total. Crea audit log. |
| `PUT` | `/orders/:id/status` | Agent JWT | `{ "status": "processing\|cancelled" }` | Cambiar estado. Emite WS `order:status_changed` |
| `GET` | `/orders/:id/audit` | Agent JWT | — | Trail de auditoria |
| `POST` | `/orders/:id/notes` | Agent JWT | `{ "note": "Cliente pide factura" }` | Agrega nota (crea audit log event_type=note_added) |

### 5.6 Payments

| Method | Path | Auth | Body | Descripcion |
|--------|------|------|------|-------------|
| `POST` | `/payments/links` | Agent JWT | `{ "order_id": "uuid", "method": "c2p\|binance\|transfer\|zelle\|credit_card", "amount": 150.00, "customer_phone": "+58412...", "bank_code": "0102" }` | Crea link de pago. Genera external_ref (`vsl_XXXX_timestamp`), URL (`https://pay.vesselcrm.com/{ref}`), expira en 24h |
| `GET` | `/payments/links/:id` | Agent JWT | — | Estado del link |
| `GET` | `/payments/transactions` | Agent JWT | `?page=1&limit=20&order_id=uuid&status=confirmed` | Lista transacciones |
| `POST` | `/payments/simulate/webhook` | Agent JWT | `{ "txn_id": "txn_123", "method": "c2p", "amount": 150.00, "status": "confirmed\|failed" }` | Simula webhook de pago (dev/test). Crea PaymentTransaction con gateway="simulated" |

### 5.7 Analytics

| Method | Path | Auth | Query | Descripcion |
|--------|------|------|-------|-------------|
| `GET` | `/analytics/kpis` | Agent JWT | `?range=today\|7d\|30d` | KPI cards |
| `GET` | `/analytics/revenue` | Agent JWT | `?range=7d\|30d&granularity=day` | `{ labels: [...], values: [...] }` |
| `GET` | `/analytics/activity` | Agent JWT | `?limit=20` | Live activity feed |
| `GET` | `/analytics/rr-capacity` | Agent JWT | — | RR team capacity |

### 5.8 Settings — ERP

| Method | Path | Auth | Query/Body | Descripcion |
|--------|------|------|-----------|-------------|
| `GET` | `/settings/erp` | Agent JWT | — | Config ERP del tenant |
| `PUT` | `/settings/erp` | Agent JWT | `{ "erp_type": "saint", "server_ip": "...", "server_port": 8080, "api_key": "...", "sync_frequency": 5 }` (parcial) | Upsert config ERP |
| `POST` | `/settings/erp/test` | Agent JWT | — | **Mock** — `{ "success": true, "message": "ok", "latency_ms": 45 }` |
| `PUT` | `/settings/erp/pipelines` | Agent JWT | `{ "sync_inventory": true, "sync_prices": true, "sync_customers": false, "sync_sales": true }` (parcial) | Activar/desactivar pipelines |
| `POST` | `/settings/erp/sync` | Agent JWT | — | **Mock** — `{ "success": true, "records_affected": 0 }` |
| `GET` | `/settings/erp/logs` | Agent JWT | `?page=1&limit=30` | Historial de sync |
| `GET` | `/settings/erp/health` | Agent JWT | — | `{ last_sync_at, pending_deltas, error_rate, uptime, zone }` |

### 5.9 Settings — Tenant Admin (RequireRole: owner, tenant_admin)

| Method | Path | Body | Descripcion |
|--------|------|------|-------------|
| `GET` | `/settings/meta` | — | Config WhatsApp/Meta (campos sensibles enmascarados) |
| `PUT` | `/settings/meta` | `{ "waba_id": "...", "phone_number_id": "...", "graph_api_token": "...", "webhook_verify_token": "...", "is_active": true }` (parcial) | Actualizar config Meta. Tokens se encriptan automaticamente |
| `GET` | `/settings/payment-gateway/:gateway` | — | Config de pasarela (gateway: ramblay/pagoflash/binance). API keys ocultas |
| `PUT` | `/settings/payment-gateway/:gateway` | `{ "api_url": "...", "api_key": "...", "api_secret": "...", "is_active": true }` (parcial) | Actualizar config pasarela |

### 5.10 Sync — ERP Delta (Header X-API-Key)

| Method | Path | Auth | Body | Descripcion |
|--------|------|------|------|-------------|
| `POST` | `/sync/delta` | `X-API-Key` header | `{ "products": [{ "sku": "ABC-123", "stock": 42, "price": 99.99, "cost": 60.00 }] }` | Procesa delta del ERP. Busca tenant por API key, actualiza stock/precio/costo por SKU |

### 5.11 Platform Admin (Admin JWT + RequirePlatformRole)

| Method | Path | Body/Query | Descripcion |
|--------|------|-----------|-------------|
| `GET` | `/admin/stats` | — | `{ total_tenants, active_tenants, total_users, total_orders, total_revenue, active_chats_24h }` |
| `GET` | `/admin/tenants` | `?page=1&limit=20&plan=growth&search=term` | Lista tenants |
| `POST` | `/admin/tenants` | `{ "business_name": "...", "plan": "essentials\|growth\|pro", "phone": "..." }` | Crear tenant |
| `GET` | `/admin/tenants/:id` | — | Detalle del tenant |
| `PUT` | `/admin/tenants/:id` | `{ "business_name": "...", "plan": "pro" }` (parcial) | Actualizar tenant |
| `GET` | `/admin/tenants/:id/users` | — | Lista usuarios del tenant |
| `POST` | `/admin/tenants/:id/users` | `{ "full_name": "...", "email": "...", "password": "...", "role": "owner\|admin\|agent\|tenant_admin" }` | Crear usuario en tenant |

### 5.12 Webhooks (Publicos)

| Method | Path | Descripcion | Notas |
|--------|------|-------------|-------|
| `GET` | `/webhooks/meta` | Verificacion Meta (hub.mode=subscribe) | Valida `hub.verify_token` contra `tenant_meta_configs.webhook_verify_token`. Retorna `hub.challenge` |
| `POST` | `/webhooks/meta` | Webhook de mensajes WhatsApp | Parsea mensajes entrantes, resuelve tenant via `phone_number_id`, llama `HandleIncomingMessage` |
| `POST` | `/webhooks/payment/:gateway` | Webhook de pasarela de pago | **Stub** — solo verifica status="success" y retorna 200. Gateway: ramblay/pagoflash/binance |

### 5.13 Health

| Method | Path | Response |
|--------|------|----------|
| `GET` | `/health` | `{ "status": "ok", "service": "vessel-api" }` |

---

## 6. WebSocket

**Conexion:** `ws://host:port/ws?token=<jwt>`
- El token se valida via `auth.ValidateToken()` (JWT de agente o admin).
- El hub registra al agente y transmite eventos a agentes y tenants.

### 6.1 Eventos Emitidos

| Evento | Payload | Trigger |
|--------|---------|---------|
| `thread:new` | `ChatThread` | Nuevo chat entrante por WhatsApp |
| `message:new` | `ChatMessage` | Nuevo mensaje en hilo activo |
| `thread:assigned` | `{ "thread_id": "uuid", "agent_id": "uuid" }` | Asignacion de agente a hilo |
| `order:status_changed` | `{ "order_id": "uuid", "status": "paid" }` | Cambio de estado de orden |
| `payment:confirmed` | `{ "order_id": "uuid", "amount": 150.00, "txn_id": "..." }` | Webhook de pago confirmado |
| `agent:status` | `{ "agent_id": "uuid", "is_online": true }` | Agente cambia online/offline |
| `erp:sync_complete` | `{ "records_affected": 10, "status": "success" }` | Sincronizacion ERP finalizada |
| `stock:updated` | `{ "product_id": "uuid", "new_stock": 35 }` | Stock actualizado |

### 6.2 Metodos del Hub (Go)
- `SendToAgent(agentID, eventType, payload)` — envia a un agente especifico
- `SendToTenant(tenantID, eventType, payload)` — envia a todos los agentes de un tenant

---

## 7. Flujos de Negocio

### 7.1 Chat → Orden → Pago

```
1. POST /webhooks/meta              ← Cliente escribe por WhatsApp (Meta Cloud API)
2. Server: crea/actualiza chat_thread + chat_message (sender_type=customer)
3. Server: auto-asigna agente via Round-Robin
4. WS → agent: event "thread:new"   ← Aparece en bandeja
5. GET  /catalog/products?search=   ← Agente busca producto
6. POST /threads/:id/messages/carousel  ← Agente envia carrusel
7. Agent: crea orden desde frontend
8. POST /orders                     ← Agente crea orden con items
9. POST /payments/links             ← Agente genera link de pago
10. POST /threads/:id/messages/payment-link  ← Agente envia link al chat
11. WS → agent: event "message:new" ← Link aparece en tiempo real
12. POST /webhooks/payment/ramblay  ← Pasarela confirma pago (stub)
13. Server: crea payment_transaction (confirmed)
14. Server: order.status = 'paid', order_audit_log, chat_message tipo 'system'
15. Server: product.stock -= quantity
16. WS → agent: event "payment:confirmed"  ← Alerta verde
17. WS → agent: event "order:status_changed"
```

### 7.2 Sincronizacion ERP (Delta)

```
1. Windows Daemon (Go/C#) consulta SQL Server local (Saint/Profit)
2. Daemon calcula deltas: productos con stock/precio modificado
3. POST /api/v1/sync/delta (header X-API-Key: erp_api_key del tenant)
   Body: { "products": [{ "sku": "ABC-123", "stock": 42, "price": 99.99, "cost": 60.00 }] }
4. Server valida api_key → identifica tenant_id
5. Server actualiza products.stock, products.price, products.cost, products.erp_last_sync_at
6. Server inserta erp_sync_log (event_type: 'inventory_sync')
7. Server actualiza erp_connections.last_sync_at, last_sync_status
8. WS → agent: event "stock:updated" (para items con stock cambiado)
```

### 7.3 Seed de Datos Demo (cmd/server/seed.go)

Al iniciar el servidor, si las tablas estan vacias, se inserta automaticamente:

| Entidad | Cantidad | Datos |
|---------|----------|-------|
| Tenant | 1 | "Vessel Demo" plan=growth, ID fijo |
| Users/Agents | 3 | carlos@demo.com (owner), maria@demo.com (admin), pedro@demo.com (agent). Todos password: demo123 |
| Customers | 2 | Pedro Ramirez (584141234567, V-12345678, Av. Principal, Caracas), Ana Martinez (584241234568, V-87654321, Calle 5, Maracaibo) |
| Categories | 2 | "Frenos", "Lubricantes" |
| Products | 4 | Pastillas de Freno, Discos de Freno, Aceite 10W-40, Liquido de Frenos |
| Meta Config | 1 | phone_number_id=123456789, waba_id y tokens encriptados |
| Payment Gateways | 3 | Ramblay, PagoFlash, Binance Pay (todos inactivos) |
| ERP Connection | 1 | saint, 192.168.1.10:8080, sync cada 5 min |

---

## 8. Configuracion (.env)

| Variable | Descripcion | Ejemplo |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL URL (pgx format) | `postgresql://user:pass@host:5432/db?sslmode=require` |
| `REDIS_URL` | Redis URL | `rediss://user:pass@host:6379` |
| `JWT_SECRET` | Secreto para firmar tokens | 32+ chars |
| `JWT_REFRESH_SECRET` | Secreto para refresh tokens | 32+ chars |
| `ENCRYPTION_KEY` | Clave AES-256 (32 bytes / 64 hex chars) | `a1b2c3d4e5f6...` |
| `SERVER_HOST` | Host de escucha | `0.0.0.0` |
| `SERVER_PORT` | Puerto | `8080` |
| `CORS_ALLOWED_ORIGINS` | Origenes CORS | `http://localhost:5173` |
| `SEED_SUPERADMIN_EMAIL` | Email del superadmin a crear | `admin@vesselcrm.com` |
| `SEED_SUPERADMIN_PASSWORD` | Password del superadmin | `changeme123` |
| `SEED_DEMO_ENABLED` | Habilitar seed de datos demo | `true` |

---

## 9. Estructura del Proyecto

```
vessel-api/
├── cmd/server/
│   ├── main.go              # Entry point, DI, rutas, migraciones
│   └── seed.go              # Seed idempotente de datos demo
├── internal/
│   ├── auth/                # JWT, middleware agent/admin, bcrypt
│   ├── config/              # Viper config (.env)
│   ├── crypto/              # AES-256-GCM encrypt/decrypt
│   ├── handler/             # HTTP handlers (auth, agent, customer, thread, message, product, order, payment, analytics, settings, webhook, sync, admin)
│   ├── model/               # Structs de dominio (tenant, user, chat, product, order, payment, erp, analytics, platform_admin, tenant_config)
│   ├── redis/               # Cliente Redis
│   ├── repository/          # SQL queries (pgx)
│   ├── service/             # Logica de negocio
│   └── ws/                  # WebSocket hub
├── migrations/              # SQL (golang-migrate)
│   ├── 000001_init_schema.up.sql
│   ├── 000002_tenant_configs.up.sql
│   └── 000003_platform_admins.up.sql
├── .env                     # Configuracion real (gitignored)
├── .env.example             # Template
├── go.mod
└── go.sum
```
