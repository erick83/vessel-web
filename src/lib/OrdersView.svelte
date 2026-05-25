<script lang="ts">
  // Svelte 5 Runes for order state
  let selectedFilter = $state<string>('all'); // all, pending, paid
  let selectedOrderId = $state<string>('ORD-8829');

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
  }

  // Mock Orders Data
  const orders: Order[] = [
    { 
      id: 'ORD-8829', 
      customer: 'Mariana Villalobos', 
      shortCustomer: 'Mariana V.',
      date: 'Oct 12, 14:20', 
      amount: 1240.00, 
      method: 'Pago Móvil', 
      methodIcon: 'account_balance_wallet',
      status: 'paid',
      phone: '+58 412 555 1234',
      items: [
        { name: 'Sony WH-1000XM5', qty: 1, price: 399.00, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDSTEioG0kg02NbOl3Auzj9wb8y_lh4W6VRams_uxUQuOL5upKYBk0mQ-kx8rEBYn000p2SPV3B1YU8mEBefYn_zOd2NUeHlX5SwfnrT19Bd4rhPo5c1X6YiA63l3Gote88wwhOIyJWKakD1s_2UviU8X8rLY-v_TVwfKdbm7AcwcGmapaCUvxqLJGaVxSa3hRIHeouU5X52ZRbMgIMOx4JIctgMuJ86GIf_zTA6LV0jAm1FZWqmSzXgDylCpujRWPEXjmvHJPTXRs' },
        { name: 'Keychron Q1 Pro', qty: 2, price: 420.00, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCaWFkTj7lZK10ceW3sCZy-Z0iqV2NJkypvCcP1WbzdQ6NBYQFla2CcJ8u4h5hfo5JJKZ2-ArTjKkDNwwFYvujocLpHZy6tYncSUBcGRHQ8U7HOY6_XniOl35qvLBfpyJkP-jkyCVCEO6V-v39SGL2QF9vTt_fI_d5yEYhK22mCODOJtLfUA7ky_ZMPNPcv98WYDlsLOTtW3UT6QFJPCsG0cCyGYNqM_Ccuce05eHJzXE90nL-DCp3NEMqY2AIXcpYasVJw_V2GOPc' }
      ],
      auditTrail: [
        { title: 'Payment Received', desc: 'Webhook confirm: txn_552199', time: '14:22:15 - Success', type: 'success' },
        { title: 'Verification Pending', desc: 'Reference matching: V-4421', time: '14:20:45 - In progress', type: 'pending' },
        { title: 'Checkout Initiated', desc: 'Agent: Alex_Workspace', time: '14:18:02 - Logged', type: 'neutral' }
      ]
    },
    { 
      id: 'ORD-8830', 
      customer: 'Carlos Ruiz', 
      shortCustomer: 'Carlos Ruiz',
      date: 'Oct 12, 13:45', 
      amount: 450.25, 
      method: 'Binance', 
      methodIcon: 'currency_bitcoin',
      status: 'processing',
      phone: '+58 424 555 4321',
      items: [
        { name: 'Ceramic Performance Brake Pads', qty: 1, price: 345.50, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBxdBFTykXCUBTWxhsETUlv64d4MVHl3pMRP-0QCdSa5bNFlZxW2TxHBfV-H8lw6RDIwvoNgyoeBH6iawpoylMxkr1ANTiJNc7IQwA73AP1nRjsRQzIXw_aMh7ubqtTb0T6OGMy3QgXsarMaPTkmFuaW7jlHg5IM4nyG5OsDReIOo7zNaQi1oC7FH7Vwqqkc8HTG-TOr908lExhWn79Fs3upb6Zk8LHDRn8EmxYnakT1QDJVxlE8CiWjPzP67S9fsl4D0ox_8-DgJc' },
        { name: 'Platinum 5W-30 Motor Oil', qty: 1, price: 54.99, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAHTtuRLF9NysYRophjTDfEoBJBCMvgSWcKfqNIvpCeMIqY6nd8KN_syJz0Xe9RaAaeHImGsRuJA6Z6CtEdicOtfRJ9CyiIdD7382xLwm-Qj78o6Gr677XHuN8XAxFKbmzxSgKaK1w9VNuwbwpURXK5GoyUUVMc4xVp63JTHdfvrc8t4gfnekOdrnBxHFFVPA2_teENBkH1K28w48ddfD52jUJm8kfMa41c1rV96IycTIMRPhwZs1G37mSv3yHkrVpjmaEBCO4xgcw' }
      ],
      auditTrail: [
        { title: 'Payment Processing', desc: 'Awaiting Binance webhook verification', time: '13:52:10 - Processing', type: 'pending' },
        { title: 'Checkout Initiated', desc: 'Agent: Sarah_Workspace', time: '13:45:00 - Logged', type: 'neutral' }
      ]
    },
    { 
      id: 'ORD-8831', 
      customer: 'Elena Gomez', 
      shortCustomer: 'Elena G.',
      date: 'Oct 12, 11:10', 
      amount: 3100.00, 
      method: 'Zelle', 
      methodIcon: 'payments',
      status: 'pending',
      phone: '+1 305 555 9876',
      items: [
        { name: 'V8 High-Pressure Turbocharger', qty: 2, price: 1249.00, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCMppkKlF-YKgTEhfmDIYmW2B17LVYvYXtm3mYkjA64ShcfMk2if1bZm5GNoOKQ4iWzz-nNBd1Euu5tasdq9oOM4X9oaHPpqLVjaH3RnRAfNBp_4kqLWiSb7ek5EnPguZtWxWznADNemit-gSRowUQu6zfbJ7Wa1KjgID9_jvvX7wRkpaZ1LEV64gt_k14yJNVU5ZI5JxCIOFAnET-RQuR4yi5O3bOF5f_EmiZgM4_cihvj608AyRP1I6M3cip_8tQPyUTRO6C3Rw8' },
        { name: 'Adaptive Matrix LED Headlight', qty: 1, price: 602.00, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA2ONfh_bhx79KxS3zoq5403Ki980c3UVsNVSgbcL_YxgouZc1U0LPmV2p-qTn4gbfx4mwL6gDshaSHPBa2bM6_YXMlFspTw3Zyrs2UxJbEmXhIg9o832xudkDLx1D7Lh3Cu-dAl_8NvlP2XfG5EbivfTCzPZ022V96URhQopQ8LcQiM5flo3-YKie1gRzF_MCUyYbNCW4bCQcjvFESlyB3mNW5CEYmN7fjroN1ESJWOKTXpqaTWkEnNHGMuHjz9DX6Bc7R_ztikiY' }
      ],
      auditTrail: [
        { title: 'Awaiting Bank Transfer', desc: 'Zelle transfer link sent to customer', time: '11:12:00 - Pending', type: 'pending' },
        { title: 'Checkout Initiated', desc: 'Agent: Alex_Workspace', time: '11:10:00 - Logged', type: 'neutral' }
      ]
    },
    { 
      id: 'ORD-8832', 
      customer: 'Store Pickup #4', 
      shortCustomer: 'Store Pickup #4',
      date: 'Oct 11, 16:30', 
      amount: 120.00, 
      method: 'Credit Card', 
      methodIcon: 'credit_card',
      status: 'cancelled',
      phone: 'N/A',
      items: [
        { name: 'Platinum 5W-30 Motor Oil', qty: 2, price: 54.99, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAHTtuRLF9NysYRophjTDfEoBJBCMvgSWcKfqNIvpCeMIqY6nd8KN_syJz0Xe9RaAaeHImGsRuJA6Z6CtEdicOtfRJ9CyiIdD7382xLwm-Qj78o6Gr677XHuN8XAxFKbmzxSgKaK1w9VNuwbwpURXK5GoyUUVMc4xVp63JTHdfvrc8t4gfnekOdrnBxHFFVPA2_teENBkH1K28w48ddfD52jUJm8kfMa41c1rV96IycTIMRPhwZs1G37mSv3yHkrVpjmaEBCO4xgcw' }
      ],
      auditTrail: [
        { title: 'Order Cancelled', desc: 'Payment failed after 3 authorization retries', time: '16:35:10 - Cancelled', type: 'error' },
        { title: 'Checkout Initiated', desc: 'Cashier Workspace 3', time: '16:30:00 - Logged', type: 'neutral' }
      ]
    }
  ];

  // Active selected order reactive helper
  let selectedOrder = $derived<Order | undefined>(orders.find(o => o.id === selectedOrderId));

  // Filter logic
  let filteredOrders = $derived<Order[]>(
    orders.filter(o => {
      if (selectedFilter === 'all') return true;
      if (selectedFilter === 'pending') return o.status === 'pending' || o.status === 'processing';
      if (selectedFilter === 'paid') return o.status === 'paid';
      return true;
    })
  );

  /**
   * Selects an order by its ID.
   */
  function selectOrder(orderId: string): void {
    selectedOrderId = orderId;
  }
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
                    <span class="material-symbols-outlined text-[16px]">{order.methodIcon}</span>
                    <span>{order.method}</span>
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
            <span class="font-data-mono">${(selectedOrder.amount - 1.00).toFixed(2)}</span>
          </div>
          <div class="total-row grandtotal">
            <span>Total</span>
            <span class="font-data-mono text-secondary">${selectedOrder.amount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <!-- Audit trail -->
      <div class="audit-card">
        <h4 class="section-title">
          <span class="material-symbols-outlined text-[18px]">terminal</span>
          PAYMENT AUDIT TRAIL
        </h4>
        <div class="audit-timeline">
          {#each selectedOrder.auditTrail as audit}
            <div class="audit-item {audit.type}-dot">
              <p class="audit-title">{audit.title}</p>
              <p class="audit-desc">{audit.desc}</p>
              <span class="audit-time font-data-mono">{audit.time}</span>
            </div>
          {/each}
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
</style>
