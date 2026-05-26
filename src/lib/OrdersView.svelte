<script lang="ts">
  import type { User } from '../models/user';
  import { onMount } from 'svelte';

  interface OrdersProps {
    currentUser?: User | null;
    activeTenantId?: string;
  }

  let { currentUser = null, activeTenantId = "" }: OrdersProps = $props();

  // Fallback to localStorage if currentUser is not passed
  let localUser: User | null = null;
  const authData = localStorage.getItem("vessel_auth");
  if (authData) {
    try {
      localUser = JSON.parse(authData).user;
    } catch (e) {}
  }

  const user = $derived(currentUser || localUser);

  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1';

  function getHeaders(): Record<string, string> {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const auth = localStorage.getItem("vessel_auth");
    if (auth) {
      try {
        const data = JSON.parse(auth);
        headers["Authorization"] = `Bearer ${data.token}`;
      } catch (e) {}
    }
    return headers;
  }

  async function apiCall(path: string, options: RequestInit = {}): Promise<any> {
    const mergedHeaders = new Headers(getHeaders());
    if (options.headers) {
      new Headers(options.headers).forEach((value, key) => {
        mergedHeaders.set(key, value);
      });
    }

    let url = `${API_BASE}${path}`;

    if (user?.role === "system_admin" && activeTenantId) {
      try {
        const urlObj = new URL(url);
        urlObj.searchParams.set("tenant_id", activeTenantId);
        url = urlObj.toString();
      } catch (e) {
        const separator = url.includes("?") ? "&" : "?";
        url = `${url}${separator}tenant_id=${activeTenantId}`;
      }
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers: mergedHeaders,
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(
          body?.error?.message || `Request failed (${response.status})`
        );
      }
      if (response.status === 204) return null;
      return await response.json();
    } catch (e) {
      console.error(`API call to ${path} failed:`, e);
      throw e;
    }
  }

  // Svelte 5 Runes for order state
  let selectedFilter = $state<string>('all'); // all, pending, paid
  let selectedOrderId = $state<string>('');

  interface OrderItem {
    name: string;
    qty: number;
    price: number;
    image: string;
  }

  interface AuditTrailItem {
    title: string;
    desc: string;
    time: string;
    type: 'success' | 'pending' | 'neutral' | 'error';
  }

  interface Order {
    id: string;
    realId: string;
    customerId?: string;
    customer: string;
    shortCustomer: string;
    date: string;
    amount: number;
    method: string;
    methodIcon: string;
    status: 'paid' | 'processing' | 'pending' | 'cancelled' | string;
    phone: string;
    items: OrderItem[];
    auditTrail: AuditTrailItem[];
    subtotal?: number;
    tax?: number;
  }

  // Reactive state arrays and maps
  let ordersList = $state<Order[]>([]);
  let customersMap = $state<Record<string, { name: string; phone: string }>>({});
  let transactionsMap = $state<Record<string, string>>({}); // orderId -> method name

  let isLoading = $state<boolean>(false);
  let isDetailsLoading = $state<boolean>(false);
  let isAuditLoading = $state<boolean>(false);

  // Selected Order and details
  let selectedOrderDetails = $state<{ items: OrderItem[] } | null>(null);
  let selectedOrderAuditTrail = $state<AuditTrailItem[]>([]);

  // Add Note state
  let noteText = $state<string>('');
  let isAddingNote = $state<boolean>(false);

  // Derived active selected order
  let selectedOrder = $derived.by<Order | undefined>(() => {
    const brief = ordersList.find(o => o.id === selectedOrderId || o.realId === selectedOrderId);
    if (!brief) return undefined;
    return {
      ...brief,
      items: selectedOrderDetails?.items || [],
      auditTrail: selectedOrderAuditTrail
    };
  });

  // Filter logic applied to the dynamic ordersList state
  let filteredOrders = $derived<Order[]>(
    ordersList.filter(o => {
      if (selectedFilter === 'all') return true;
      if (selectedFilter === 'pending') return o.status === 'pending' || o.status === 'processing';
      if (selectedFilter === 'paid') return o.status === 'paid';
      return true;
    })
  );

  const methodMap: Record<string, { label: string, icon: string }> = {
    c2p: { label: 'Pago Móvil', icon: 'account_balance_wallet' },
    binance: { label: 'Binance', icon: 'currency_bitcoin' },
    zelle: { label: 'Zelle', icon: 'payments' },
    credit_card: { label: 'Credit Card', icon: 'credit_card' },
    transfer: { label: 'Bank Transfer', icon: 'account_balance' }
  };

  /**
   * Fetch all customers to populate map for local lookup
   */
  async function fetchCustomersMap(): Promise<void> {
    try {
      const res = await apiCall('/customers?limit=100');
      if (res && res.data) {
        const newMap: Record<string, { name: string; phone: string }> = {};
        res.data.forEach((cust: any) => {
          newMap[cust.id] = {
            name: cust.full_name || 'Customer',
            phone: cust.phone || 'N/A'
          };
        });
        customersMap = newMap;
      }
    } catch (e) {
      console.warn('Failed to fetch customers:', e);
    }
  }

  /**
   * Fallback: Fetch a single customer on the fly if missing in pre-fetched map
   */
  async function fetchSingleCustomer(customerId: string): Promise<{ name: string; phone: string } | null> {
    try {
      const cust = await apiCall(`/customers/${customerId}`);
      if (cust) {
        const info = {
          name: cust.full_name || 'Customer',
          phone: cust.phone || 'N/A'
        };
        customersMap = {
          ...customersMap,
          [customerId]: info
        };
        return info;
      }
    } catch (e) {
      console.warn(`Failed to fetch individual customer ${customerId}:`, e);
    }
    return null;
  }

  /**
   * Fetch recent transactions to map payment methods to orders
   */
  async function fetchTransactionsMap(): Promise<void> {
    try {
      const res = await apiCall('/payments/transactions?limit=100');
      if (res && res.data) {
        const newMap: Record<string, string> = {};
        res.data.forEach((txn: any) => {
          if (txn.order_id) {
            newMap[txn.order_id] = txn.method || '';
          }
        });
        transactionsMap = newMap;
      }
    } catch (e) {
      console.warn('Failed to fetch transactions:', e);
    }
  }

  /**
   * Fetch all orders from backend
   */
  async function fetchOrders(): Promise<void> {
    isLoading = true;
    try {
      const res = await apiCall('/orders?limit=100');
      if (res && res.data) {
        ordersList = res.data.map((o: any) => {
          // Resolve customer name and phone
          const custInfo = customersMap[o.customer_id] || { name: 'Customer', phone: 'N/A' };

          // Map payment method only if status is paid or processing
          let method = 'Pago Móvil';
          let methodIcon = 'account_balance_wallet';

          if (o.status === 'paid' || o.status === 'processing') {
            const m = transactionsMap[o.id];
            if (m && methodMap[m]) {
              method = methodMap[m].label;
              methodIcon = methodMap[m].icon;
            }
          } else {
            method = '—';
            methodIcon = 'help_outline';
          }

          // Format ISO CreatedAt timestamp to human readable: "Oct 12, 14:20"
          let dateStr = 'N/A';
          if (o.created_at) {
            try {
              const d = new Date(o.created_at);
              const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
              dateStr = `${months[d.getMonth()]} ${d.getDate()}, ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
            } catch (e) {}
          }

          return {
            id: o.order_number || o.id,
            realId: o.id,
            customerId: o.customer_id,
            customer: custInfo.name,
            shortCustomer: custInfo.name.split(' ')[0] + (custInfo.name.split(' ')[1] ? ' ' + custInfo.name.split(' ')[1][0] + '.' : ''),
            date: dateStr,
            amount: o.total || 0,
            method,
            methodIcon,
            status: o.status || 'pending',
            phone: custInfo.phone,
            items: [],
            auditTrail: []
          };
        });

        // Fire off background resolution for any customers that returned 'Customer' (fallback)
        ordersList.forEach(async (order) => {
          if (order.customerId && (!customersMap[order.customerId] || customersMap[order.customerId].name === 'Customer')) {
            const info = await fetchSingleCustomer(order.customerId);
            if (info) {
              order.customer = info.name;
              order.shortCustomer = info.name.split(' ')[0] + (info.name.split(' ')[1] ? ' ' + info.name.split(' ')[1][0] + '.' : '');
              order.phone = info.phone;
            }
          }
        });
      }
    } catch (e) {
      console.error('Failed to fetch orders:', e);
      ordersList = [];
    } finally {
      isLoading = false;
    }
  }

  /**
   * Fetch order item details
   */
  async function fetchOrderDetails(realId: string): Promise<void> {
    isDetailsLoading = true;
    try {
      const res = await apiCall(`/orders/${realId}`);
      if (res) {
        selectedOrderDetails = {
          items: (res.items || []).map((item: any) => ({
            name: item.product_name || 'Product',
            qty: item.quantity || 1,
            price: item.unit_price || 0,
            image: item.product_image || 'https://lh3.googleusercontent.com/aida-public/AB6AXuCDcVZDjz5981HmGg6HPWmS_nHxzMJkpGFa6tJhIJwrBVYhI6IQ50aeQndH-1WfhjW3rRlYtV_bKXdI22Ddh5LnLHvfzaj-LjsGqlZ4SI9E717PDuGyI4jRtYjtGjWSyaePmuiXsckmsredkDWyyBHkkJ_-fxehKEbfbtmaaDNaz-S1FWEubUE009ThBmWb3pp66hiY4oyID6hkFfHlN1iPOYacBwCyVTPicWGdYH-OA8DJwkr4cQ61jw907idE01rADuFuxItht_s'
          }))
        };
      }
    } catch (e) {
      console.error(`Failed to fetch order details for ${realId}:`, e);
      selectedOrderDetails = null;
    } finally {
      isDetailsLoading = false;
    }
  }

  /**
   * Fetch audit trail logs
   */
  async function fetchOrderAuditTrail(realId: string): Promise<void> {
    isAuditLoading = true;
    try {
      const res = await apiCall(`/orders/${realId}/audit`);
      if (res && Array.isArray(res)) {
        selectedOrderAuditTrail = res.map((log: any) => {
          let type: 'success' | 'pending' | 'neutral' | 'error' = 'neutral';
          const ev = log.event_type || '';
          if (ev === 'payment_received' || ev === 'confirmed') {
            type = 'success';
          } else if (ev === 'created' || ev === 'processing') {
            type = 'pending';
          } else if (ev === 'cancelled' || ev === 'payment_failed' || ev === 'error') {
            type = 'error';
          }

          let timeStr = 'N/A';
          if (log.created_at) {
            try {
              const d = new Date(log.created_at);
              timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' - ' + d.toLocaleDateString();
            } catch (e) {}
          }

          return {
            title: log.title || 'Event Logged',
            desc: log.description || '',
            time: timeStr,
            type
          };
        });
      } else {
        selectedOrderAuditTrail = [];
      }
    } catch (e) {
      console.warn(`Failed to fetch audit log for order ${realId}:`, e);
      selectedOrderAuditTrail = [];
    } finally {
      isAuditLoading = false;
    }
  }

  /**
   * Action handler: Selects an order and triggers details/audit fetching
   */
  function selectOrder(orderId: string): void {
    selectedOrderId = orderId;
    const orderObj = ordersList.find(o => o.id === orderId || o.realId === orderId);
    if (orderObj) {
      fetchOrderDetails(orderObj.realId);
      fetchOrderAuditTrail(orderObj.realId);
    }
  }

  /**
   * Action handler: Adds a new note via POST request
   */
  async function handleAddNote(): Promise<void> {
    const selected = ordersList.find(o => o.id === selectedOrderId || o.realId === selectedOrderId);
    if (!selected || !noteText.trim()) return;

    isAddingNote = true;
    try {
      await apiCall(`/orders/${selected.realId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: noteText.trim() })
      });
      noteText = '';
      // Reload audit trail immediately
      await fetchOrderAuditTrail(selected.realId);
    } catch (e) {
      console.error('Failed to add note:', e);
    } finally {
      isAddingNote = false;
    }
  }

  /**
   * Handle incoming WebSocket message and auto-update order data in real time
   */
  function handleWebSocketEvent(wsMsg: any): void {
    if (!wsMsg || !wsMsg.event) return;

    switch (wsMsg.event) {
      case "order:status_changed":
        if (wsMsg.payload) {
          const changedOrderId = wsMsg.payload.order_id;
          const newStatus = wsMsg.payload.status;

          // Update order status locally in place
          ordersList = ordersList.map(o => 
            o.realId === changedOrderId ? { ...o, status: newStatus } : o
          );

          // If the currently selected order is affected, refresh its details/audit logs
          const selected = ordersList.find(o => o.id === selectedOrderId || o.realId === selectedOrderId);
          if (selected && selected.realId === changedOrderId) {
            fetchOrderDetails(selected.realId);
            fetchOrderAuditTrail(selected.realId);
          }
        }
        break;

      case "payment:confirmed":
        if (wsMsg.payload) {
          const changedOrderId = wsMsg.payload.order_id;

          // Refresh the transactions map and reload orders list to update payment methods/icons
          fetchTransactionsMap().then(() => {
            fetchOrders();
          });

          // Refresh details & audit log for currently selected order if affected
          const selected = ordersList.find(o => o.id === selectedOrderId || o.realId === selectedOrderId);
          if (selected && selected.realId === changedOrderId) {
            fetchOrderDetails(selected.realId);
            fetchOrderAuditTrail(selected.realId);
          }
        }
        break;
    }
  }

  // Reactive Effect: Reload configurations and orders when activeTenantId changes
  $effect(() => {
    const tenant = activeTenantId;
    fetchCustomersMap().then(() => {
      fetchTransactionsMap().then(() => {
        fetchOrders().then(() => {
          // Auto select first order if available
          if (ordersList.length > 0) {
            selectOrder(ordersList[0].id);
          } else {
            selectedOrderId = '';
          }
        });
      });
    });
  });

  // Lifecycle Mount
  onMount(() => {
    // Listen to global WebSocket custom event dispatched from App.svelte
    const handleWs = (event: Event) => {
      const customEvent = event as CustomEvent;
      handleWebSocketEvent(customEvent.detail);
    };

    window.addEventListener("vessel-ws", handleWs);
    return () => {
      window.removeEventListener("vessel-ws", handleWs);
    };
  });
</script>

<div class="orders-view">
  <!-- LEFT: Orders List Table -->
  <section class="orders-list-section">
    <div class="orders-list-header">
      <div>
        <h2 class="view-title">Order Management</h2>
        <p class="view-subtitle">Real-time payment tracking and fulfillment.</p>
      </div>
      
      <!-- Filter tabs -->
      <div class="filter-tabs">
        <button class="filter-tab {selectedFilter === 'all' ? 'active' : ''}" onclick={() => selectedFilter = 'all'}>All Orders</button>
        <button class="filter-tab {selectedFilter === 'pending' ? 'active' : ''}" onclick={() => selectedFilter = 'pending'}>Pending</button>
        <button class="filter-tab {selectedFilter === 'paid' ? 'active' : ''}" onclick={() => selectedFilter = 'paid'}>Paid</button>
        <div class="divider"></div>
        <button class="filter-btn-more">
          <span class="material-symbols-outlined text-[16px]">calendar_today</span>
          Last 30 Days
        </button>
      </div>
    </div>

    <!-- Table Card Container -->
    <div class="table-card">
      <div class="table-wrapper custom-scrollbar">
        <table class="orders-table">
          <thead>
            <tr>
              <th>ORDER ID</th>
              <th>CUSTOMER</th>
              <th>DATE</th>
              <th>AMOUNT</th>
              <th>METHOD</th>
              <th>STATUS</th>
              <th class="text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {#if isLoading}
              <tr>
                <td colspan="7" class="text-center py-8">
                  <div class="loading-box">
                    <span class="material-symbols-outlined animate-spin text-[24px] text-secondary">sync</span>
                    <p class="text-[12px] mt-1 text-on-surface-variant">Loading orders...</p>
                  </div>
                </td>
              </tr>
            {:else if filteredOrders.length === 0}
              <tr>
                <td colspan="7" class="text-center py-8">
                  <div class="empty-box">
                    <span class="material-symbols-outlined text-[32px] text-outline-variant">shopping_cart</span>
                    <p class="text-[12px] mt-1 text-on-surface-variant">No orders found.</p>
                  </div>
                </td>
              </tr>
            {:else}
              {#each filteredOrders as order}
                <tr 
                  class="order-row {selectedOrderId === order.id ? 'selected' : ''}" 
                  onclick={() => selectOrder(order.id)}
                >
                  <td class="col-id font-data-mono">#{order.id}</td>
                  <td class="col-cust">{order.shortCustomer}</td>
                  <td class="col-date">{order.date}</td>
                  <td class="col-amt font-data-mono">${order.amount.toFixed(2)}</td>
                  <td class="col-method">
                    <div class="method-box">
                      {#if order.method !== '—'}
                        <span class="material-symbols-outlined text-[16px]">{order.methodIcon}</span>
                        <span>{order.method}</span>
                      {:else}
                        <span class="text-outline-variant">—</span>
                      {/if}
                    </div>
                  </td>
                  <td class="col-status">
                    <span class="status-chip {order.status}">
                      <span class="status-dot"></span>
                      {order.status}
                    </span>
                  </td>
                  <td class="col-actions text-right">
                    <button class="action-menu-btn"><span class="material-symbols-outlined">more_vert</span></button>
                  </td>
                </tr>
              {/each}
            {/if}
          </tbody>
        </table>
      </div>
    </div>
  </section>
 
  <!-- RIGHT: Order Details Drawer -->
  {#if selectedOrder}
    <aside class="order-details-sidebar">
      <!-- Summary top card -->
      <div class="order-summary-card">
        <div class="summary-header">
          <div>
            <span class="summary-lbl">ACTIVE ORDER</span>
            <h3 class="summary-id font-data-mono">#{selectedOrder.id}</h3>
          </div>
          <span class="summary-status-tag {selectedOrder.status}">
            {selectedOrder.status === 'paid' ? 'SALE CLOSED' : selectedOrder.status.toUpperCase()}
          </span>
        </div>
        <div class="summary-fields">
          <div class="summary-field">
            <span class="field-lbl">Customer</span>
            <span class="field-val">{selectedOrder.customer}</span>
          </div>
          <div class="summary-field">
            <span class="field-lbl">Phone</span>
            <span class="field-val font-data-mono">{selectedOrder.phone}</span>
          </div>
        </div>
        <div class="summary-actions">
          <button class="btn btn-white w-full">
            <span class="material-symbols-outlined text-[18px]">print</span> Print Receipt
          </button>
          <button class="btn-share"><span class="material-symbols-outlined text-[18px]">share</span></button>
        </div>
      </div>
 
      <!-- Items List -->
      <div class="items-card">
        <h4 class="section-title">
          <span class="material-symbols-outlined text-[18px]">shopping_bag</span>
          ORDER ITEMS
        </h4>
        {#if isDetailsLoading}
          <div class="loading-box py-8 text-center">
            <span class="material-symbols-outlined animate-spin text-[20px] text-secondary">sync</span>
            <p class="text-[11px] text-on-surface-variant">Loading items...</p>
          </div>
        {:else}
          <div class="items-list custom-scrollbar">
            {#each selectedOrder.items as item}
              <div class="item-row">
                <img src={item.image} alt={item.name} class="item-img" />
                <div class="item-info">
                  <p class="item-name">{item.name}</p>
                  <p class="item-qty">Qty: {item.qty}</p>
                </div>
                <span class="item-price font-data-mono">${item.price.toFixed(2)}</span>
              </div>
            {/each}
          </div>
          <div class="items-totals">
            <div class="total-row subtotal">
              <span>Subtotal</span>
              <span class="font-data-mono">${(selectedOrder.subtotal ?? (selectedOrder.amount / 1.16)).toFixed(2)}</span>
            </div>
            <div class="total-row tax">
              <span>Tax (16%)</span>
              <span class="font-data-mono">${(selectedOrder.tax ?? (selectedOrder.amount - (selectedOrder.amount / 1.16))).toFixed(2)}</span>
            </div>
            <div class="total-row grandtotal">
              <span>Total</span>
              <span class="font-data-mono text-secondary">${selectedOrder.amount.toFixed(2)}</span>
            </div>
          </div>
        {/if}
      </div>
 
      <!-- Audit card -->
      <div class="audit-card">
        <h4 class="section-title">
          <span class="material-symbols-outlined text-[18px]">terminal</span>
          PAYMENT AUDIT TRAIL
        </h4>
        {#if isAuditLoading}
          <div class="loading-box py-8 text-center">
            <span class="material-symbols-outlined animate-spin text-[20px] text-secondary">sync</span>
            <p class="text-[11px] text-on-surface-variant">Loading audit logs...</p>
          </div>
        {:else if selectedOrder.auditTrail.length === 0}
          <p class="empty-audit-text">No audit logs found for this order.</p>
        {:else}
          <div class="audit-timeline">
            {#each selectedOrder.auditTrail as audit}
              <div class="audit-item {audit.type}-dot">
                <p class="audit-title">{audit.title}</p>
                <p class="audit-desc">{audit.desc}</p>
                <span class="audit-time font-data-mono">{audit.time}</span>
              </div>
            {/each}
          </div>
        {/if}

        <!-- Add Note Section -->
        <div class="add-note-section">
          <textarea 
            bind:value={noteText}
            placeholder="Add a new note to this order..."
            class="note-textarea"
            rows="2"
            disabled={isAddingNote}
          ></textarea>
          <button 
            class="btn btn-primary btn-sm mt-2 w-full" 
            onclick={handleAddNote}
            disabled={isAddingNote || !noteText.trim()}
          >
            {#if isAddingNote}
              <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Saving...
            {:else}
              <span class="material-symbols-outlined text-[16px]">add_comment</span> Add Note
            {/if}
          </button>
        </div>
      </div>
    </aside>
  {/if}
</div>

<style>
  .orders-view {
    display: flex;
    flex-grow: 1;
    height: 100%;
    overflow: hidden;
    background-color: var(--vessel-light);
    padding: var(--margin-desktop);
    gap: 20px;
  }

  .orders-list-section {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    gap: 20px;
    overflow: hidden;
  }
  
  .orders-list-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }
  .view-title {
    font-size: 20px;
    font-weight: 700;
  }
  .view-subtitle {
    font-size: 13px;
    color: var(--on-surface-variant);
  }

  .filter-tabs {
    display: flex;
    align-items: center;
    background-color: white;
    border: 1px solid var(--border-subtle);
    padding: 3px;
    border-radius: var(--radius-lg);
    gap: 2px;
  }
  .filter-tab {
    border: none;
    background: none;
    padding: 6px 16px;
    font-size: 12px;
    font-weight: 600;
    border-radius: var(--radius-md);
    color: var(--on-surface-variant);
    cursor: pointer;
    transition: all 0.2s;
  }
  .filter-tab.active {
    background-color: var(--surface-container-high);
    color: var(--on-surface);
  }
  .filter-tabs .divider {
    width: 1px;
    height: 16px;
    background-color: var(--border-subtle);
    margin: 0 4px;
  }
  .filter-btn-more {
    border: none;
    background: none;
    font-size: 12px;
    font-weight: 600;
    color: var(--on-surface-variant);
    padding: 6px 12px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  /* Table styles */
  .table-card {
    background-color: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .table-wrapper {
    flex-grow: 1;
    overflow: auto;
  }
  .orders-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }
  .orders-table th {
    background-color: rgba(248, 250, 252, 0.5);
    border-bottom: 1px solid var(--border-subtle);
    padding: 16px 24px;
    font-size: 11px;
    font-weight: 700;
    color: var(--on-surface-variant);
    letter-spacing: 0.05em;
  }
  .orders-table tbody tr {
    border-bottom: 1px solid var(--border-subtle);
    cursor: pointer;
    transition: background-color 0.2s;
  }
  .orders-table tbody tr:hover {
    background-color: var(--surface-container-low);
  }
  .orders-table tbody tr.selected {
    background-color: rgba(0, 81, 213, 0.03);
  }
  .orders-table td {
    padding: 16px 24px;
    font-size: 13px;
  }
  .col-id {
    color: var(--secondary);
    font-weight: 600;
  }
  .col-cust {
    font-weight: 600;
  }
  .col-date {
    color: var(--on-surface-variant);
  }
  .col-amt {
    font-weight: 700;
  }
  .method-box {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--on-surface-variant);
  }
  .action-menu-btn {
    border: none;
    background: none;
    cursor: pointer;
    color: var(--on-surface-variant);
    padding: 4px;
    border-radius: var(--radius-sm);
  }
  .action-menu-btn:hover {
    background-color: var(--surface-container);
    color: var(--on-surface);
  }
  .text-right {
    text-align: right;
  }

  /* Status chip */
  .status-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: var(--radius-full);
    font-size: 11px;
    font-weight: 600;
    text-transform: capitalize;
  }
  .status-chip.paid {
    background-color: var(--success-surface);
    color: var(--action-green);
  }
  .status-chip.paid .status-dot { background-color: var(--action-green); }

  .status-chip.processing {
    background-color: var(--secondary-fixed);
    color: var(--secondary);
  }
  .status-chip.processing .status-dot { background-color: var(--secondary); }

  .status-chip.pending {
    background-color: var(--surface-container-high);
    color: var(--on-surface-variant);
  }
  .status-chip.pending .status-dot { background-color: var(--outline); }

  .status-chip.cancelled {
    background-color: var(--error-bg);
    color: var(--status-error);
  }
  .status-chip.cancelled .status-dot { background-color: var(--status-error); }
  
  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: var(--radius-full);
  }

  /* Right details Sidebar drawer */
  .order-details-sidebar {
    width: 360px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    overflow-y: auto;
    flex-shrink: 0;
  }

  .order-summary-card {
    background-color: var(--vessel-navy);
    color: white;
    padding: 24px;
    border-radius: var(--radius-xl);
    border: 1px solid rgba(255, 255, 255, 0.1);
    box-shadow: 0 10px 15px -3px rgba(30, 41, 59, 0.15);
  }
  .summary-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20px;
  }
  .summary-lbl {
    font-size: 10px;
    opacity: 0.6;
    letter-spacing: 0.05em;
  }
  .summary-id {
    font-size: 18px;
    font-weight: 700;
    margin-top: 2px;
  }
  .summary-status-tag {
    font-size: 9px;
    font-weight: 800;
    padding: 3px 8px;
    border-radius: var(--radius-sm);
    text-transform: uppercase;
  }
  .summary-status-tag.paid {
    background-color: var(--action-green);
    color: white;
  }
  .summary-status-tag.processing {
    background-color: var(--secondary);
    color: white;
  }
  .summary-status-tag.pending {
    background-color: rgba(255, 255, 255, 0.2);
    color: white;
  }
  .summary-status-tag.cancelled {
    background-color: var(--status-error);
    color: white;
  }

  .summary-fields {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .summary-field {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
  }
  .field-lbl {
    opacity: 0.6;
  }
  .field-val {
    font-weight: 600;
  }

  .summary-actions {
    display: flex;
    gap: 8px;
    margin-top: 20px;
  }
  .btn-white {
    background-color: white;
    color: var(--vessel-navy);
    padding: 8px 16px;
    border-radius: var(--radius-md);
    font-size: 12px;
    font-weight: 700;
  }
  .btn-white:hover {
    background-color: rgba(255, 255, 255, 0.9);
  }
  .btn-share {
    padding: 8px;
    background-color: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: white;
    border-radius: var(--radius-md);
    cursor: pointer;
    display: flex;
    align-items: center;
  }
  .btn-share:hover {
    background-color: rgba(255, 255, 255, 0.15);
  }

  /* Items Card */
  .items-card {
    background-color: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 24px;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
  }
  .section-title {
    font-size: 11px;
    font-weight: 700;
    color: var(--on-surface-variant);
    letter-spacing: 0.05em;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    text-transform: uppercase;
  }
  .items-list {
    flex-grow: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-bottom: 16px;
  }
  .item-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .item-img {
    width: 44px;
    height: 44px;
    border-radius: var(--radius-md);
    object-fit: cover;
    background-color: var(--vessel-light);
    border: 1px solid var(--border-subtle);
  }
  .item-info {
    flex-grow: 1;
    min-width: 0;
  }
  .item-name {
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .item-qty {
    font-size: 11px;
    color: var(--on-surface-variant);
    margin-top: 2px;
  }
  .item-price {
    font-size: 12px;
    font-weight: 700;
  }

  .items-totals {
    border-top: 1px solid var(--border-subtle);
    padding-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .total-row {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
  }
  .total-row.subtotal {
    color: var(--on-surface-variant);
  }
  .total-row.grandtotal {
    font-size: 15px;
    font-weight: 800;
  }

  /* Audit card */
  .audit-card {
    background-color: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 24px;
  }
  .audit-timeline {
    position: relative;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .audit-timeline::before {
    content: '';
    position: absolute;
    left: 4px;
    top: 6px;
    bottom: 6px;
    width: 2px;
    background-color: var(--border-subtle);
  }
  .audit-item {
    position: relative;
  }
  .audit-item::before {
    content: '';
    position: absolute;
    left: -21px;
    top: 4px;
    width: 10px;
    height: 10px;
    border-radius: var(--radius-full);
    border: 2px solid white;
    z-index: 10;
  }
  .success-dot::before { background-color: var(--action-green); }
  .pending-dot::before { background-color: var(--secondary); }
  .neutral-dot::before { background-color: var(--outline); }
  .error-dot::before { background-color: var(--status-error); }

  .audit-title {
    font-size: 12px;
    font-weight: 700;
  }
  .audit-desc {
    font-size: 11px;
    color: var(--on-surface-variant);
    margin-top: 2px;
  }
  .audit-time {
    font-size: 10px;
    color: var(--outline-variant);
    margin-top: 4px;
    display: block;
  }

  .add-note-section {
    border-top: 1px solid var(--border-subtle);
    padding-top: 16px;
    margin-top: 16px;
    display: flex;
    flex-direction: column;
  }

  .note-textarea {
    width: 100%;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    font-size: 12px;
    font-family: inherit;
    resize: none;
    outline: none;
    background-color: var(--vessel-light);
    color: var(--on-surface);
    transition: all 0.2s;
  }

  .note-textarea:focus {
    border-color: var(--secondary);
    background-color: white;
    box-shadow: 0 0 0 2px rgba(0, 81, 213, 0.05);
  }

  .btn-sm {
    padding: 6px 12px;
    font-size: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-weight: 700;
  }

  .mt-2 {
    margin-top: 8px;
  }

  .loading-box, .empty-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 32px 0;
    color: var(--on-surface-variant);
  }

  .py-8 {
    padding-top: 32px;
    padding-bottom: 32px;
  }

  .text-center {
    text-align: center;
  }

  .text-outline-variant {
    color: var(--outline-variant);
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .animate-spin {
    animation: spin 1s linear infinite;
    display: inline-block;
  }

  .empty-audit-text {
    font-size: 11px;
    color: var(--on-surface-variant);
    font-style: italic;
    padding: 16px 0;
    text-align: center;
  }
</style>
