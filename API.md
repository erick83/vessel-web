# API.md — Vessel CRM Backend

Guia de referencia para generar la API del backend en Go. Define entidades, base de datos, endpoints REST y flujos de negocio alineados con el prototipo frontend (`vessel-web`) y el documento de vision (`Vessel.md`).

---

## 1. Agrupacion de Recursos (Domain Groups)

Del analisis del frontend se identificaron 15+ entidades de datos que se agrupan en **7 modulos de dominio**:

| Modulo | Entidades | Vistas Svelte que consumen |
|--------|-----------|---------------------------|
| **Identity** | `tenants`, `users`/`agents` | Sidebar (avatar), Analytics (leaderboard) |
| **Messaging** | `chat_threads`, `chat_messages` | InboxView (thread list, chat panel) |
| **Catalog** | `products`, `product_categories` | InboxView (quick widget), CatalogView (grid + detail) |
| **Orders** | `orders`, `order_items`, `order_audit_log` | InboxView (cart → checkout), OrdersView (table + drawer) |
| **Payments** | `payment_links`, `payment_transactions` | InboxView (payment modal, webhook simulation) |
| **Analytics** | (vistas materializadas / agregaciones) | AnalyticsView (KPIs, chart, leaderboard, RR) |
| **Settings** | `erp_connections`, `erp_sync_logs` | SettingsView (config, toggles, health) |

---

## 2. Esquema de Base de Datos (PostgreSQL)

### 2.1 Diagrama de Relaciones

```
tenants 1──┬──* users
           ├──* customers
           ├──* chat_threads ──* chat_messages
           ├──* product_categories ──* products
           ├──* orders ──┬──* order_items
           │             └──* order_audit_log
           ├──* payment_links ──* payment_transactions
           ├──1 erp_connections ──* erp_sync_logs
           └──* agent_assignments

customers ──* chat_threads
users      ──* chat_messages (sender)
users      ──* orders (created_by)
products   ──* order_items
users      ──* order_audit_log (performed_by)
```

### 2.2 Tablas (DDL)

```sql
-- ============================================================
-- 1. IDENTITY: MULTI-TENANT + USUARIOS
-- ============================================================

CREATE TABLE tenants (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name VARCHAR(255) NOT NULL,
    plan          VARCHAR(20)  NOT NULL CHECK (plan IN ('essentials', 'growth', 'pro')),
    phone         VARCHAR(20),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    full_name     VARCHAR(150) NOT NULL,
    email         VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'agent' CHECK (role IN ('owner', 'admin', 'agent')),
    avatar_url    TEXT,
    is_online     BOOLEAN      NOT NULL DEFAULT false,
    max_capacity  INTEGER      NOT NULL DEFAULT 10,  -- max concurrent chats
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE(tenant_id, email)
);

CREATE TABLE customers (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    full_name     VARCHAR(200) NOT NULL,
    phone         VARCHAR(30)  NOT NULL,              -- WhatsApp phone number
    tags          TEXT[]       NOT NULL DEFAULT '{}', -- ['VIP CLIENT', 'TOYOTA OWNER']
    notes         TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE(tenant_id, phone)
);

-- Indices
CREATE INDEX idx_users_tenant     ON users(tenant_id);
CREATE INDEX idx_customers_tenant ON customers(tenant_id);
CREATE INDEX idx_customers_phone  ON customers(tenant_id, phone);
```

```sql
-- ============================================================
-- 2. MESSAGING: HILOS + MENSAJES (WhatsApp)
-- ============================================================

CREATE TABLE chat_threads (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    customer_id   UUID         NOT NULL REFERENCES customers(id),
    assigned_to   UUID         REFERENCES users(id),           -- agent assigned
    status        VARCHAR(20)  NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'closed')),
    priority      VARCHAR(10)  DEFAULT NULL CHECK (priority IN ('high', 'medium', 'low')),
    last_message  TEXT,
    last_message_at TIMESTAMPTZ,
    unread_count  INTEGER      NOT NULL DEFAULT 0,
    wa_message_id VARCHAR(100),                                -- Meta WhatsApp message ID (for conversation window tracking)
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE chat_messages (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    thread_id     UUID         NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
    sender_type   VARCHAR(10)  NOT NULL CHECK (sender_type IN ('customer', 'agent', 'system')),
    sender_id     UUID,                                        -- NULL if customer, users.id if agent
    message_type  VARCHAR(20)  NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'carousel', 'payment_link', 'interactive', 'image', 'template')),
    body          TEXT,                                        -- text content or JSON payload for carousel/payment_link
    payload       JSONB,                                       -- structured data: carousel products, payment amount+ref
    wa_message_id VARCHAR(100),                                -- Meta WhatsApp message ID
    is_read       BOOLEAN      NOT NULL DEFAULT false,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Indices
CREATE INDEX idx_threads_tenant   ON chat_threads(tenant_id);
CREATE INDEX idx_threads_customer ON chat_threads(customer_id);
CREATE INDEX idx_threads_agent    ON chat_threads(assigned_to);
CREATE INDEX idx_threads_status   ON chat_threads(tenant_id, status);

CREATE INDEX idx_messages_thread  ON chat_messages(thread_id);
CREATE INDEX idx_messages_created ON chat_messages(thread_id, created_at);
```

```sql
-- ============================================================
-- 3. CATALOG: PRODUCTOS + CATEGORIAS
-- ============================================================

CREATE TABLE product_categories (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name          VARCHAR(100) NOT NULL,                       -- 'Braking', 'Lubricants', 'Engine Systems', 'Electrical'
    description   TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE(tenant_id, name)
);

CREATE TABLE products (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    category_id   UUID         REFERENCES product_categories(id),
    name          VARCHAR(300) NOT NULL,
    sku           VARCHAR(50)  NOT NULL,
    price         NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    cost          NUMERIC(12,2),                               -- cost price from ERP
    stock         INTEGER      NOT NULL DEFAULT 0 CHECK (stock >= 0),
    low_stock_threshold INTEGER  DEFAULT 5,                    -- triggers lowStock alert
    image_url     TEXT,
    description   TEXT,
    is_active     BOOLEAN      NOT NULL DEFAULT true,
    erp_last_sync_at TIMESTAMPTZ,                              -- last time stock/price was synced from Saint/Profit
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE(tenant_id, sku)
);

-- Indices
CREATE INDEX idx_products_tenant   ON products(tenant_id);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_sku      ON products(tenant_id, sku);
CREATE INDEX idx_products_search   ON products USING gin (name gin_trgm_ops);  -- trigram for fuzzy search
```

```sql
-- ============================================================
-- 4. ORDERS: ORDENES + ITEMS + AUDITORIA
-- ============================================================

CREATE TABLE orders (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    order_number  VARCHAR(20)  NOT NULL,                       -- 'ORD-8829' (generated: ORD-YYYYMMDD-XXXX)
    customer_id   UUID         REFERENCES customers(id),
    thread_id     UUID         REFERENCES chat_threads(id),    -- chat where this order originated
    created_by    UUID         NOT NULL REFERENCES users(id),  -- agent who created the order
    status        VARCHAR(15)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'paid', 'cancelled')),
    subtotal      NUMERIC(12,2) NOT NULL,
    tax           NUMERIC(12,2) NOT NULL DEFAULT 0,
    total         NUMERIC(12,2) NOT NULL,
    currency      VARCHAR(3)   NOT NULL DEFAULT 'USD',
    notes         TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE(tenant_id, order_number)
);

CREATE TABLE order_items (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id      UUID         NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id    UUID         REFERENCES products(id),
    product_name  VARCHAR(300) NOT NULL,                       -- snapshot at time of order
    product_sku   VARCHAR(50)  NOT NULL,
    product_image TEXT,
    quantity      INTEGER      NOT NULL CHECK (quantity > 0),
    unit_price    NUMERIC(12,2) NOT NULL,
    total_price   NUMERIC(12,2) NOT NULL,                      -- quantity * unit_price
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE order_audit_log (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id      UUID         NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    event_type    VARCHAR(20)  NOT NULL CHECK (event_type IN ('created', 'payment_received', 'payment_failed', 'processing', 'cancelled', 'note_added')),
    title         VARCHAR(200) NOT NULL,                       -- 'Payment Received'
    description   TEXT,                                        -- 'Webhook confirm: txn_552199'
    performed_by  UUID         REFERENCES users(id),           -- agent or system
    metadata      JSONB,                                       -- extra context (webhook payload, old_status, etc.)
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Indices
CREATE INDEX idx_orders_tenant   ON orders(tenant_id);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_status   ON orders(tenant_id, status);
CREATE INDEX idx_orders_date     ON orders(tenant_id, created_at DESC);

CREATE INDEX idx_order_items_order ON order_items(order_id);

CREATE INDEX idx_audit_order    ON order_audit_log(order_id);
CREATE INDEX idx_audit_created  ON order_audit_log(order_id, created_at);
```

```sql
-- ============================================================
-- 5. PAYMENTS: LINKS DE PAGO + TRANSACCIONES
-- ============================================================

CREATE TABLE payment_links (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    order_id        UUID         REFERENCES orders(id),
    method          VARCHAR(20)  NOT NULL CHECK (method IN ('c2p', 'binance', 'transfer', 'zelle', 'credit_card')),
    amount          NUMERIC(12,2) NOT NULL,
    currency        VARCHAR(3)   NOT NULL DEFAULT 'USD',
    customer_phone  VARCHAR(30),                                -- target phone for C2P
    bank_code       VARCHAR(20),                                -- '0102' for C2P bank selection
    external_ref    VARCHAR(100),                               -- reference code sent to payment gateway
    external_url    TEXT,                                       -- URL returned by payment gateway (Ramblay/PagoFlash)
    status          VARCHAR(15)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'paid', 'expired', 'failed')),
    expires_at      TIMESTAMPTZ,                                -- link expiration
    created_by      UUID         NOT NULL REFERENCES users(id), -- agent who generated
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE payment_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_link_id UUID         REFERENCES payment_links(id),
    tenant_id       UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    order_id        UUID         REFERENCES orders(id),
    gateway         VARCHAR(30)  NOT NULL,                      -- 'ramblay', 'pagoflash', 'binance_pay'
    gateway_txn_id  VARCHAR(100),                               -- transaction ID from payment gateway
    method          VARCHAR(20)  NOT NULL,
    amount          NUMERIC(12,2) NOT NULL,
    currency        VARCHAR(3)   NOT NULL DEFAULT 'USD',
    status          VARCHAR(15)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed', 'refunded')),
    raw_webhook     JSONB,                                      -- full webhook payload for audit
    confirmed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Indices
CREATE INDEX idx_paylinks_order    ON payment_links(order_id);
CREATE INDEX idx_paylinks_status   ON payment_links(tenant_id, status);

CREATE INDEX idx_txns_order        ON payment_transactions(order_id);
CREATE INDEX idx_txns_link         ON payment_transactions(payment_link_id);
```

```sql
-- ============================================================
-- 6. SETTINGS: ERP SYNC + AGENT ASSIGNMENT
-- ============================================================

CREATE TABLE erp_connections (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id         UUID         NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
    erp_type          VARCHAR(30)  NOT NULL DEFAULT 'saint' CHECK (erp_type IN ('saint', 'profit', 'custom_sql')),
    api_key           VARCHAR(100) NOT NULL,                    -- vessel_live_pk_xxx
    server_ip         VARCHAR(45)  NOT NULL,                    -- '192.168.1.10'
    server_port       INTEGER      NOT NULL DEFAULT 8080,
    sync_frequency    INTEGER      NOT NULL DEFAULT 5,          -- minutes (5, 15, 60, 1440)
    sync_inventory    BOOLEAN      NOT NULL DEFAULT true,
    sync_prices       BOOLEAN      NOT NULL DEFAULT true,
    sync_customers    BOOLEAN      NOT NULL DEFAULT false,
    sync_sales        BOOLEAN      NOT NULL DEFAULT true,
    is_connected      BOOLEAN      NOT NULL DEFAULT false,
    last_sync_at      TIMESTAMPTZ,
    last_sync_status  VARCHAR(10)  CHECK (last_sync_status IN ('success', 'error')),
    error_rate        NUMERIC(5,2),                             -- 0.04 (%)
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE erp_sync_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    erp_connection_id UUID       NOT NULL REFERENCES erp_connections(id) ON DELETE CASCADE,
    event_type      VARCHAR(30)  NOT NULL CHECK (event_type IN ('inventory_sync', 'price_sync', 'customer_sync', 'sales_sync', 'connection_test', 'connection_error')),
    status          VARCHAR(10)  NOT NULL DEFAULT 'success' CHECK (status IN ('success', 'error')),
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    records_affected INTEGER,
    error_message   TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE agent_assignments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id         UUID         NOT NULL REFERENCES users(id),
    thread_id       UUID         NOT NULL REFERENCES chat_threads(id),
    assigned_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    released_at     TIMESTAMPTZ,                                -- when agent closes or transfers
    assignment_method VARCHAR(20) NOT NULL DEFAULT 'round_robin' CHECK (assignment_method IN ('round_robin', 'manual', 'transfer')),
    UNIQUE(thread_id)                                           -- one agent per thread at a time
);

-- Indices
CREATE INDEX idx_erp_conn_tenant   ON erp_connections(tenant_id);
CREATE INDEX idx_sync_log_tenant   ON erp_sync_logs(tenant_id);
CREATE INDEX idx_sync_log_created  ON erp_sync_logs(tenant_id, created_at DESC);

CREATE INDEX idx_assignments_agent  ON agent_assignments(user_id);
CREATE INDEX idx_assignments_tenant ON agent_assignments(tenant_id);
```

```sql
-- ============================================================
-- 7. EXTENSIONES REQUERIDAS
-- ============================================================

-- Trigram para busqueda fuzzy en products.name
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

---

## 3. Diseno de API REST

### 3.1 Convenciones

| Aspecto | Convencion |
|---------|-----------|
| Base path | `/api/v1` |
| Autenticacion | Bearer token (JWT) |
| Multi-tenant | `tenant_id` extraido del JWT, **no** en la URL |
| Formato | JSON (`Content-Type: application/json`) |
| Paginacion | `?page=1&limit=20` en `GET /list` |
| Respuesta paginada | `{ data: [...], meta: { page, limit, total } }` |
| Errores | `{ error: { code: "INVALID_INPUT", message: "..." } }` |
| Timestamps | ISO 8601 (`2026-05-24T14:22:00Z`) |
| IDs | UUID v4 en strings |
| WebSockets | `wss://api.vesselcrm.com/ws?token=<jwt>` |

### 3.2 Endpoints por Modulo

---

#### Identity — `/api/v1/auth`, `/api/v1/agents`

| Method | Path | Descripcion | Request Body / Params | Response |
|--------|------|-------------|----------------------|----------|
| `POST` | `/auth/login` | Login agente | `{ email, password }` | `{ token, user: { id, name, role, tenant_id } }` |
| `POST` | `/auth/refresh` | Refrescar token | `{ refresh_token }` | `{ token, refresh_token }` |
| `GET` | `/agents` | Listar agentes del tenant | `?page=&limit=&status=online\|offline` | `{ data: Agent[], meta }` |
| `GET` | `/agents/:id` | Perfil de un agente | — | `Agent` |
| `PUT` | `/agents/:id/status` | Cambiar online/offline | `{ is_online: bool }` | `Agent` |
| `GET` | `/agents/leaderboard` | Ranking de agentes hoy | `?range=today\|7d\|30d` | `{ data: LeaderboardEntry[] }` |
| `GET` | `/agents/capacity` | Capacidad Round-Robin | — | `{ data: TeamCapacity[] }` |

---

#### Messaging — `/api/v1/threads`, `/api/v1/messages`

| Method | Path | Descripcion | Request Body / Params | Response |
|--------|------|-------------|----------------------|----------|
| `GET` | `/threads` | Bandeja de chats | `?status=active\|pending\|closed&page=&limit=` | `{ data: ChatThread[], meta }` |
| `GET` | `/threads/:id` | Detalle de hilo | — | `ChatThread` (con ultimos mensajes) |
| `PUT` | `/threads/:id/assign` | Asignar a agente (manual o RR) | `{ agent_id, method }` | `ChatThread` |
| `PUT` | `/threads/:id/status` | Cambiar estado | `{ status: "closed" }` | `ChatThread` |
| `PUT` | `/threads/:id/priority` | Cambiar prioridad | `{ priority: "high" }` | `ChatThread` |
| `GET` | `/threads/:id/messages` | Historial de mensajes | `?before=&limit=50` | `{ data: ChatMessage[], meta }` |
| `POST` | `/threads/:id/messages` | Enviar mensaje (texto) | `{ body }` | `ChatMessage` |
| `POST` | `/threads/:id/messages/carousel` | Enviar carrusel de productos | `{ product_ids: [...] }` | `ChatMessage` |
| `POST` | `/threads/:id/messages/payment-link` | Enviar link de pago | `{ amount, ref }` | `ChatMessage` |

**Webhook entrante (Meta WhatsApp):**

| Method | Path | Descripcion | Notas |
|--------|------|-------------|-------|
| `POST` | `/webhooks/meta` | Webhook de Meta Cloud API | Recibe mensajes entrantes, actualiza Redis, transmite via WS |

---

#### Catalog — `/api/v1/catalog`

| Method | Path | Descripcion | Request Body / Params | Response |
|--------|------|-------------|----------------------|----------|
| `GET` | `/catalog/products` | Listar productos | `?search=&category_id=&page=&limit=&low_stock_only=` | `{ data: Product[], meta }` |
| `GET` | `/catalog/products/:id` | Detalle de producto | — | `Product` (con stock, historial de actividad) |
| `POST` | `/catalog/products` | Crear producto | `{ name, sku, price, stock, category_id, ... }` | `Product` |
| `PUT` | `/catalog/products/:id` | Actualizar producto | `{ ...campos }` | `Product` |
| `DELETE` | `/catalog/products/:id` | Desactivar producto | — | `204 No Content` |
| `POST` | `/catalog/import` | Importar desde Excel/CSV | `multipart/form-data` | `{ imported, errors: [...] }` |
| `GET` | `/catalog/categories` | Listar categorias | — | `ProductCategory[]` |
| `GET` | `/catalog/stats` | Metricas del catalogo | — | `CatalogStats` |
| `GET` | `/catalog/products/:id/activity` | Timeline de actividad | `?limit=20` | `ActivityEntry[]` |

---

#### Orders — `/api/v1/orders`

| Method | Path | Descripcion | Request Body / Params | Response |
|--------|------|-------------|----------------------|----------|
| `GET` | `/orders` | Listar ordenes | `?status=all\|pending\|paid&page=&limit=&search=` | `{ data: Order[], meta }` |
| `GET` | `/orders/:id` | Detalle de orden (con items y audit) | — | `Order` |
| `POST` | `/orders` | Crear orden desde carrito | `{ customer_id, thread_id, items: [{ product_id, qty }], notes }` | `Order` |
| `PUT` | `/orders/:id/status` | Cambiar estado | `{ status: "processing"\|"cancelled" }` | `Order` |
| `GET` | `/orders/:id/audit` | Trail de auditoria | — | `AuditEntry[]` |
| `POST` | `/orders/:id/notes` | Agregar nota a la orden | `{ note }` | `AuditEntry` |

---

#### Payments — `/api/v1/payments`

| Method | Path | Descripcion | Request Body / Params | Response |
|--------|------|-------------|----------------------|----------|
| `POST` | `/payments/links` | Generar link de pago | `{ order_id, method, amount, customer_phone, bank_code }` | `PaymentLink` |
| `GET` | `/payments/links/:id` | Estado del link | — | `PaymentLink` |
| `GET` | `/payments/transactions` | Listar transacciones | `?order_id=&status=&page=&limit=` | `{ data: PaymentTransaction[], meta }` |
| `POST` | `/payments/simulate/webhook` | Simular webhook (dev/test) | `{ txn_id, method, amount, status }` | `PaymentTransaction` |

**Webhooks entrantes (pasarelas):**

| Method | Path | Descripcion |
|--------|------|-------------|
| `POST` | `/webhooks/payment/ramblay` | Webhook de Ramblay C2P |
| `POST` | `/webhooks/payment/pagoflash` | Webhook de PagoFlash |
| `POST` | `/webhooks/payment/binance` | Webhook de Binance Pay |

Logica del webhook de pago exitoso:
1. Validar firma del webhook
2. Buscar `payment_link` por `external_ref`
3. Crear `payment_transaction` con `status = 'confirmed'`
4. Actualizar `order.status = 'paid'`
5. Insertar `order_audit_log` con `event_type = 'payment_received'`
6. Insertar `chat_message` tipo `system`: "Pago confirmado por $XX.XX — Venta Cerrada"
7. Actualizar `chat_thread.status = 'closed'`, `last_message`, `unread_count`
8. Transmitir evento por WebSocket al agente asignado → mostrar alerta verde en frontend
9. Actualizar stock en `products`: `stock = stock - order_item.quantity`

---

#### Analytics — `/api/v1/analytics`

| Method | Path | Descripcion | Params | Response |
|--------|------|-------------|--------|----------|
| `GET` | `/analytics/kpis` | KPIs del dashboard | `?range=today\|7d\|30d` | `{ data: KpiCard[] }` |
| `GET` | `/analytics/revenue` | Datos para grafico de revenue | `?range=today\|7d\|30d&granularity=hour\|day` | `{ data: { labels: [], values: [] } }` |
| `GET` | `/analytics/activity` | Feed de actividad en vivo | `?limit=20` | `{ data: LiveActivity[] }` |
| `GET` | `/analytics/rr-capacity` | Capacidad Round-Robin por equipo | — | `{ data: RrTeam[] }` |

---

#### Settings — `/api/v1/settings`

| Method | Path | Descripcion | Request Body / Params | Response |
|--------|------|-------------|----------------------|----------|
| `GET` | `/settings/erp` | Configuracion ERP actual | — | `ErpConnection` |
| `PUT` | `/settings/erp` | Actualizar config ERP | `{ erp_type, server_ip, server_port, api_key, sync_frequency }` | `ErpConnection` |
| `POST` | `/settings/erp/test` | Probar conexion al ERP | — | `{ success: bool, message, latency_ms }` |
| `PUT` | `/settings/erp/pipelines` | Activar/desactivar syncs | `{ sync_inventory, sync_prices, sync_customers, sync_sales }` | `ErpConnection` |
| `POST` | `/settings/erp/sync` | Forzar sincronizacion manual | — | `{ success: bool, records_affected }` |
| `GET` | `/settings/erp/logs` | Historial de sync | `?page=&limit=30` | `{ data: SyncLogEntry[], meta }` |
| `GET` | `/settings/erp/health` | Salud de la conexion | — | `{ last_sync_at, pending_deltas, error_rate, uptime, zone }` |

---

#### WebSocket — Eventos en Tiempo Real

Conexion: `wss://api.vesselcrm.com/ws?token=<jwt>`

**Eventos que el servidor emite al frontend:**

| Evento | Payload | Cuando |
|--------|---------|--------|
| `thread:new` | `ChatThread` | Nuevo chat entrante por WhatsApp |
| `message:new` | `ChatMessage` | Nuevo mensaje en cualquier hilo activo |
| `thread:assigned` | `{ thread_id, agent_id }` | Round-robin asigna chat |
| `payment:confirmed` | `{ order_id, amount, txn_id }` | Webhook de pago exitoso → trigger alerta verde |
| `order:status_changed` | `{ order_id, status }` | Cambio de estado de orden |
| `agent:status` | `{ agent_id, is_online }` | Agente se conecta/desconecta |
| `erp:sync_complete` | `{ records_affected, status }` | Sincronizacion ERP completada |
| `stock:updated` | `{ product_id, new_stock }` | Stock cambia (por venta o sync ERP) |

---

## 4. Flujos de Negocio Clave

### 4.1 Ciclo de Vida de un Chat → Venta

```
1. POST /webhooks/meta              ← Cliente escribe por WhatsApp
2. Server: crea/actualiza chat_thread (Redis + PostgreSQL)
3. Server: asigna agente via Round-Robin (agent_assignments)
4. WS → agent: event "thread:new"   ← Aparece en bandeja del agente
5. GET  /catalog/products?search=   ← Agente busca producto en panel lateral
6. POST /threads/:id/messages/carousel  ← Agente envia carrusel al cliente
7. POST /threads/:id/messages/payment-link  ← Agente genera link de pago
8. WS → frontend: payment link URL  ← Se muestra en el chat
9. POST /webhooks/payment/ramblay   ← Pasarela confirma pago (C2P)
10. Server: payment_transaction + order.status='paid' + audit_log
11. Server: actualiza stock (products.stock -= order_item.quantity)
12. Server: chat_message tipo 'system' (Venta Cerrada)
13. WS → agent: event "payment:confirmed"  ← Alerta verde en frontend
14. WS → agent: event "order:status_changed"  ← Orden pasa a 'paid'
```

### 4.2 Sincronizacion ERP

```
1. Windows Daemon (Go/C#) consulta SQL Server local (Saint/Profit) cada 5 min
2. Daemon calcula deltas: productos con stock/precio modificado desde ultimo sync
3. Daemon envia POST /api/v1/sync/delta (con api_key del tenant)
   Payload: { products: [{ sku, stock, price, cost }] }
4. Server valida api_key → identifica tenant_id
5. Server actualiza products.stock, products.price, products.erp_last_sync_at
6. Server inserta erp_sync_log (event_type: 'inventory_sync')
7. Server actualiza erp_connections.last_sync_at, last_sync_status, error_rate
8. Para items con stock cambiado: WS → agent: event "stock:updated"
9. Si sync_sales = true: Server envia ordenes cerradas de vuelta al ERP
```

---

## 5. Redis — Esquema de Claves

Ademas de PostgreSQL, Redis se usa para datos de alta volatilidad:

| Key Pattern | Tipo | Contenido | TTL |
|------------|------|-----------|-----|
| `ws:agent:<agent_id>` | Hash | `{ socket_id, is_online, tenant_id }` | Sesion |
| `chat:session:<thread_id>` | Hash | `{ customer_id, agent_id, status, last_activity }` | 24h |
| `chat:messages:<thread_id>` | List (capped) | Ultimos 50 mensajes JSON | Persiste |
| `rr:queue:<tenant_id>` | List | Cola de agentes disponibles para round-robin | — |
| `rr:counter:<tenant_id>` | String | Indice del proximo agente en la rotacion | — |
| `catalog:tenant:<tenant_id>` | Hash (field=sku) | Cache de productos activos | 5 min |
| `rate:meta:<tenant_id>` | String | Contador de mensajes WhatsApp del dia | 24h |
| `lock:order:<order_id>` | String | Mutex para evitar doble procesamiento de webhook | 30s |

---

## 6. Notas de Implementacion para Go

### 6.1 Librerias Recomendadas

| Proposito | Libreria |
|-----------|---------|
| HTTP router | `chi` o `gin` |
| PostgreSQL | `pgx` (pool nativo, mejor performance que `database/sql`) |
| Redis | `go-redis` |
| WebSocket | `gorilla/websocket` o `nhooyr.io/websocket` |
| Migraciones | `golang-migrate` |
| JWT | `golang-jwt/jwt` |
| Validacion | `go-playground/validator` |
| Logging | `slog` (stdlib, Go 1.21+) |

### 6.2 Estructura de Proyecto Sugerida

```
vessel-backend/
├── cmd/
│   └── server/
│       └── main.go
├── internal/
│   ├── auth/           # JWT, middleware de autenticacion
│   ├── tenant/         # Middleware de multi-tenant
│   ├── handler/        # HTTP handlers por dominio
│   │   ├── auth.go
│   │   ├── agent.go
│   │   ├── thread.go
│   │   ├── message.go
│   │   ├── product.go
│   │   ├── order.go
│   │   ├── payment.go
│   │   ├── analytics.go
│   │   ├── settings.go
│   │   ├── webhook.go
│   │   └── sync.go
│   ├── service/        # Logica de negocio
│   ├── repository/     # Acceso a datos (SQL queries)
│   ├── model/          # Structs de dominio
│   ├── ws/             # WebSocket hub
│   └── redis/          # Redis helpers
├── migrations/         # Archivos SQL de migraciones
└── go.mod
```

---

## 7. Resumen de Entidades vs Endpoints (Quick Reference)

| Entidad | Crear | Leer (lista) | Leer (uno) | Actualizar | Eliminar |
|---------|-------|-------------|-----------|------------|----------|
| Agent | — | `GET /agents` | `GET /agents/:id` | `PUT /agents/:id/status` | — |
| ChatThread | (webhook) | `GET /threads` | `GET /threads/:id` | `PUT /threads/:id/...` | — |
| ChatMessage | `POST /threads/:id/messages` | `GET /threads/:id/messages` | — | — | — |
| Product | `POST /catalog/products` | `GET /catalog/products` | `GET /catalog/products/:id` | `PUT /catalog/products/:id` | `DELETE /catalog/products/:id` |
| Order | `POST /orders` | `GET /orders` | `GET /orders/:id` | `PUT /orders/:id/status` | — |
| PaymentLink | `POST /payments/links` | — | `GET /payments/links/:id` | — | — |
| PaymentTxn | (webhook) | `GET /payments/transactions` | — | — | — |
| ErpConnection | — | `GET /settings/erp` | — | `PUT /settings/erp` | — |
| SyncPipeline | — | — | — | `PUT /settings/erp/pipelines` | — |
| SyncLog | (system) | `GET /settings/erp/logs` | — | — | — |
| KPI / Analytics | — | `GET /analytics/*` | — | — | — |
