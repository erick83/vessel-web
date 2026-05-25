<script lang="ts">
  let searchQuery = $state<string>('');
  let isDetailPanelOpen = $state<boolean>(false);

  interface CatalogProduct {
    id: string;
    name: string;
    price: number;
    stock: number;
    category: string;
    sku: string;
    lowStock: boolean;
    image: string;
  }

  let selectedProduct = $state<CatalogProduct | null>(null);

  // Products
  const products: CatalogProduct[] = [
    { id: 'trb', name: 'V8 High-Pressure Turbocharger', price: 1249.00, stock: 3, category: 'Engine Systems', sku: 'TRB-001-X', lowStock: true, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCMppkKlF-YKgTEhfmDIYmW2B17LVYvYXtm3mYkjA64ShcfMk2if1bZm5GNoOKQ4iWzz-nNBd1Euu5tasdq9oOM4X9oaHPpqLVjaH3RnRAfNBp_4kqLWiSb7ek5EnPguZtWxWznADNemit-gSRowUQu6zfbJ7Wa1KjgID9_jvvX7wRkpaZ1LEV64gt_k14yJNVU5ZI5JxCIOFAnET-RQuR4yi5O3bOF5f_EmiZgM4_cihvj608AyRP1I6M3cip_8tQPyUTRO6C3Rw8' },
    { id: 'brk', name: 'Ceramic Performance Brake Pads', price: 345.50, stock: 42, category: 'Braking', sku: 'BRK-552-L', lowStock: false, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBxdBFTykXCUBTWxhsETUlv64d4MVHl3pMRP-0QCdSa5bNFlZxW2TxHBfV-H8lw6RDIwvoNgyoeBH6iawpoylMxkr1ANTiJNc7IQwA73AP1nRjsRQzIXw_aMh7ubqtTb0T6OGMy3QgXsarMaPTkmFuaW7jlHg5IM4nyG5OsDReIOo7zNaQi1oC7FH7Vwqqkc8HTG-TOr908lExhWn79Fs3upb6Zk8LHDRn8EmxYnakT1QDJVxlE8CiWjPzP67S9fsl4D0ox_8-DgJc' },
    { id: 'oil', name: 'Platinum 5W-30 Motor Oil', price: 54.99, stock: 156, category: 'Lubricants', sku: 'OIL-990-P', lowStock: false, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAHTtuRLF9NysYRophjTDfEoBJBCMvgSWcKfqNIvpCeMIqY6nd8KN_syJz0Xe9RaAaeHImGsRuJA6Z6CtEdicOtfRJ9CyiIdD7382xLwm-Qj78o6Gr677XHuN8XAxFKbmzxSgKaK1w9VNuwbwpURXK5GoyUUVMc4xVp63JTHdfvrc8t4gfnekOdrnBxHFFVPA2_teENBkH1K28w48ddfD52jUJm8kfMa41c1rV96IycTIMRPhwZs1G37mSv3yHkrVpjmaEBCO4xgcw' },
    { id: 'led', name: 'Adaptive Matrix LED Headlight', price: 890.00, stock: 12, category: 'Electrical', sku: 'LED-707-A', lowStock: false, image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA2ONfh_bhx79KxS3zoq5403Ki980c3UVsNVSgbcL_YxgouZc1U0LPmV2p-qTn4gbfx4mwL6gDshaSHPBa2bM6_YXMlFspTw3Zyrs2UxJbEmXhIg9o832xudkDLx1D7Lh3Cu-dAl_8NvlP2XfG5EbivfTCzPZ022V96URhQopQ8LcQiM5flo3-YKie1gRzF_MCUyYbNCW4bCQcjvFESlyB3mNW5CEYmN7fjroN1ESJWOKTXpqaTWkEnNHGMuHjz9DX6Bc7R_ztikiY' }
  ];

  let filteredProducts = $derived<CatalogProduct[]>(
    products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku.toLowerCase().includes(searchQuery.toLowerCase()) || p.category.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  function openDetail(product: CatalogProduct): void {
    selectedProduct = product;
    isDetailPanelOpen = true;
  }

  function closeDetail(): void {
    isDetailPanelOpen = false;
  }
</script>

<div class="catalog-view custom-scrollbar">
  <!-- Top Action Row -->
  <header class="view-header">
    <div class="view-title-block">
      <h2 class="view-title">Product Catalog</h2>
      <p class="view-subtitle">Manage items, stock counts, and ERP sync connections.</p>
    </div>
    <div class="view-actions">
      <button class="btn btn-ghost">
        <span class="material-symbols-outlined text-[18px]">file_upload</span>
        Import Excel
      </button>
      <button class="btn btn-primary">
        <span class="material-symbols-outlined text-[18px]">add</span>
        Add New Product
      </button>
    </div>
  </header>

  <!-- Summary Cards Row -->
  <div class="stats-grid">
    <div class="stat-card">
      <span class="stat-lbl">Total Inventory</span>
      <span class="stat-val">14,208</span>
      <span class="stat-trend trend-up">
        <span class="material-symbols-outlined text-[14px]">trending_up</span> 12% vs last month
      </span>
    </div>
    <div class="stat-card">
      <span class="stat-lbl">Low Stock Alerts</span>
      <span class="stat-val val-warning">24</span>
      <span class="stat-trend trend-neutral">Requires immediate attention</span>
    </div>
    <div class="stat-card">
      <span class="stat-lbl">Active Reservations</span>
      <span class="stat-val">112</span>
      <span class="stat-trend trend-info">Locked in agent chats</span>
    </div>
    <div class="stat-card">
      <span class="stat-lbl">ERP Status</span>
      <span class="stat-val val-success">Synced</span>
      <span class="stat-trend trend-neutral">Last: 5 mins ago (Saint ERP)</span>
    </div>
  </div>

  <!-- Catalog Grid Area -->
  <div class="catalog-container">
    <div class="catalog-filter-bar">
      <div class="search-container">
        <span class="material-symbols-outlined search-icon">search</span>
        <input 
          type="text" 
          placeholder="Search product name, SKU or category..." 
          bind:value={searchQuery}
          class="search-input-full"
        />
      </div>
      <div class="layout-toggle">
        <button class="toggle-btn active"><span class="material-symbols-outlined">grid_view</span></button>
        <button class="toggle-btn"><span class="material-symbols-outlined">list</span></button>
      </div>
    </div>

    <!-- Bento Grid -->
    <div class="bento-grid">
      {#each filteredProducts as prod}
        <div class="product-card {prod.lowStock ? 'warning-border' : ''}">
          <div class="prod-img-box">
            <img src={prod.image} alt={prod.name} class="prod-img" />
            {#if prod.lowStock}
              <div class="low-stock-badge">
                <span class="material-symbols-outlined text-[12px]">warning</span> Low Stock
              </div>
            {/if}
          </div>
          <div class="prod-body">
            <h3 class="prod-name">{prod.name}</h3>
            <p class="prod-cat">Category: {prod.category}</p>
            
            <div class="prod-footer">
              <div class="prod-sku-box">
                <span class="prod-sku-lbl">SKU: {prod.sku}</span>
                <span class="prod-price font-data-mono">${prod.price.toFixed(2)}</span>
              </div>
              <div class="prod-stock-box">
                <span class="prod-stock-lbl">Stock</span>
                <span class="prod-stock-val {prod.lowStock ? 'text-warning' : 'text-success'}">
                  {prod.stock} Units
                </span>
              </div>
            </div>

            <div class="prod-actions">
              <button class="btn btn-primary flex-grow" onclick={() => openDetail(prod)}>
                Reserve / View Details
              </button>
              <button class="btn btn-ghost p-2"><span class="material-symbols-outlined text-[18px]">edit</span></button>
              <button class="btn btn-ghost p-2"><span class="material-symbols-outlined text-[18px]">more_vert</span></button>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <!-- SLIDE-OVER SIDEBAR DETAILS PANEL -->
  {#if isDetailPanelOpen && selectedProduct}
    <!-- Overlay Background -->
    <div class="overlay-blur" role="button" tabindex="0" onclick={closeDetail} onkeydown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') closeDetail(); }}></div>
    
    <aside class="detail-sidebar">
      <div class="sidebar-top">
        <div>
          <h2 class="sidebar-title">{selectedProduct.name}</h2>
          <p class="sidebar-sku">SKU: {selectedProduct.sku}</p>
        </div>
        <button class="sidebar-close-btn" onclick={closeDetail}>
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>

      <div class="sidebar-content custom-scrollbar">
        <!-- Live ERP Status -->
        <div class="erp-status-alert">
          <span class="material-symbols-outlined text-action-green">sync</span>
          <div>
            <p class="erp-status-title">Saint ERP Sync: Live</p>
            <p class="erp-status-desc">Last successful handshake 5 minutes ago.</p>
          </div>
        </div>

        <!-- Stock Summary -->
        <div class="stock-summary-section">
          <h4 class="section-title">Stock Availability</h4>
          <div class="stock-rows">
            <div class="stock-row">
              <span>Physical Stock (Warehouse A)</span>
              <span class="font-bold">{selectedProduct.stock + 2} Units</span>
            </div>
            <div class="stock-row">
              <span>Reserved in Chats</span>
              <span class="text-warning font-bold">2 Units</span>
            </div>
            <div class="stock-row border-total">
              <span class="font-bold">Net Sellable Stock</span>
              <span class="text-success font-bold font-data-mono">{selectedProduct.stock} Units</span>
            </div>
          </div>
        </div>

        <!-- Recent Activity Logs -->
        <div class="activity-section">
          <h4 class="section-title">Recent Activity Log</h4>
          <div class="timeline">
            <div class="timeline-item active-dot">
              <p class="timeline-title">Stock Reserved</p>
              <p class="timeline-desc">Agent Carlos reserved 1 unit for WhatsApp Customer Carlos Mendoza</p>
              <span class="timeline-time font-data-mono">14:22 PM</span>
            </div>
            <div class="timeline-item success-dot">
              <p class="timeline-title">ERP Sync Complete</p>
              <p class="timeline-desc">Inventory levels updated from Saint SQL server</p>
              <span class="timeline-time font-data-mono">14:15 PM</span>
            </div>
            <div class="timeline-item neutral-dot">
              <p class="timeline-title">Price Synchronized</p>
              <p class="timeline-desc">Base price updated from regional price list</p>
              <span class="timeline-time font-data-mono">09:02 AM</span>
            </div>
          </div>
        </div>
      </div>

      <div class="sidebar-actions">
        <button class="btn btn-ghost flex-grow" onclick={closeDetail}>Close View</button>
        <button class="btn btn-primary flex-grow">Manual Refresh</button>
      </div>
    </aside>
  {/if}
</div>

<style>
  .catalog-view {
    padding: var(--margin-desktop);
    overflow-y: auto;
    height: 100%;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    gap: 24px;
    background-color: var(--vessel-light);
  }

  .view-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .view-title {
    font-size: 20px;
    font-weight: 700;
    color: var(--on-surface);
  }
  .view-subtitle {
    font-size: 13px;
    color: var(--on-surface-variant);
    margin-top: 2px;
  }
  .view-actions {
    display: flex;
    gap: 12px;
  }

  /* Stats cards */
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }
  .stat-card {
    background-color: white;
    padding: 20px;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .stat-lbl {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--on-surface-variant);
    letter-spacing: 0.05em;
  }
  .stat-val {
    font-size: 24px;
    font-weight: 700;
  }
  .stat-val.val-warning {
    color: var(--status-warning);
  }
  .stat-val.val-success {
    color: var(--action-green);
  }
  .stat-trend {
    font-size: 11px;
    color: var(--on-surface-variant);
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 4px;
  }
  .stat-trend.trend-up {
    color: var(--action-green);
    font-weight: 600;
  }
  .stat-trend.trend-info {
    color: var(--secondary);
  }

  /* Catalog list container */
  .catalog-container {
    background-color: white;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-subtle);
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .catalog-filter-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
  }
  .catalog-filter-bar .search-container {
    flex-grow: 1;
    max-width: 480px;
    position: relative;
  }
  .catalog-filter-bar .search-icon {
    position: absolute;
    left: 12px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--on-surface-variant);
  }
  .search-input-full {
    width: 100%;
    padding: 10px 12px 10px 40px;
    border: 1px solid var(--border-subtle);
    background-color: var(--vessel-light);
    border-radius: var(--radius-md);
    font-size: 13px;
    outline: none;
  }
  .search-input-full:focus {
    border-color: var(--secondary);
    background-color: white;
  }
  .layout-toggle {
    display: flex;
    background-color: var(--surface-container);
    padding: 3px;
    border-radius: var(--radius-md);
  }
  .toggle-btn {
    border: none;
    background: none;
    padding: 6px;
    border-radius: var(--radius-sm);
    color: var(--on-surface-variant);
    cursor: pointer;
    display: flex;
  }
  .toggle-btn.active {
    background-color: white;
    color: var(--secondary);
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  }

  /* Bento Grid */
  .bento-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 20px;
  }
  .product-card {
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    overflow: hidden;
    background-color: white;
    transition: all 0.25s ease;
  }
  .product-card:hover {
    box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05);
    border-color: var(--border-subtle);
    transform: translateY(-2px);
  }
  .product-card.warning-border {
    border-color: var(--status-warning);
    border-width: 2px;
  }
  .prod-img-box {
    height: 180px;
    background-color: var(--vessel-light);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .prod-img {
    max-height: 100%;
    max-width: 100%;
    object-fit: contain;
  }
  .low-stock-badge {
    position: absolute;
    top: 12px;
    left: 12px;
    background-color: var(--status-warning);
    color: white;
    padding: 3px 8px;
    border-radius: var(--radius-sm);
    font-size: 10px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .prod-body {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .prod-name {
    font-size: 14px;
    font-weight: 700;
    color: var(--on-surface);
  }
  .prod-cat {
    font-size: 12px;
    color: var(--on-surface-variant);
  }
  .prod-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    border-top: 1px solid var(--border-subtle);
    padding-top: 12px;
  }
  .prod-sku-lbl {
    font-size: 10px;
    text-transform: uppercase;
    color: var(--on-surface-variant);
    display: block;
  }
  .prod-price {
    font-size: 16px;
    font-weight: 700;
    color: var(--secondary);
    margin-top: 4px;
    display: block;
  }
  .prod-stock-lbl {
    font-size: 10px;
    text-transform: uppercase;
    color: var(--on-surface-variant);
    display: block;
    text-align: right;
  }
  .prod-stock-val {
    font-size: 13px;
    font-weight: 700;
    margin-top: 4px;
    display: block;
  }
  .prod-stock-val.text-success {
    color: var(--action-green);
  }
  .prod-stock-val.text-warning {
    color: var(--status-warning);
  }
  .prod-actions {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }

  /* SLIDE OVER DETAIL PANEL */
  .overlay-blur {
    position: fixed;
    inset: 0;
    background-color: rgba(30, 41, 59, 0.2);
    backdrop-filter: blur(4px);
    z-index: 60;
  }
  .detail-sidebar {
    position: fixed;
    top: 0;
    right: 0;
    width: 400px;
    height: 100vh;
    background-color: white;
    box-shadow: -10px 0 25px rgba(0,0,0,0.05);
    z-index: 70;
    display: flex;
    flex-direction: column;
    border-left: 1px solid var(--border-subtle);
    animation: slideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes slideIn {
    from { transform: translateX(100%); }
    to { transform: translateX(0); }
  }
  .sidebar-top {
    padding: 20px 24px;
    background-color: var(--vessel-navy);
    color: white;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .sidebar-title {
    font-size: 15px;
    font-weight: 800;
  }
  .sidebar-sku {
    font-size: 11px;
    opacity: 0.8;
  }
  .sidebar-close-btn {
    background: none;
    border: none;
    color: white;
    cursor: pointer;
    opacity: 0.8;
  }
  .sidebar-close-btn:hover {
    opacity: 1;
  }
  .sidebar-content {
    flex-grow: 1;
    overflow-y: auto;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 28px;
  }
  
  .erp-status-alert {
    background-color: var(--success-surface);
    border-left: 4px solid var(--action-green);
    padding: 16px;
    border-radius: 0 var(--radius-md) var(--radius-md) 0;
    display: flex;
    gap: 12px;
  }
  .erp-status-title {
    font-size: 13px;
    font-weight: 700;
    color: var(--on-surface);
  }
  .erp-status-desc {
    font-size: 11px;
    color: var(--on-surface-variant);
    margin-top: 2px;
  }

  .section-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--on-surface-variant);
    letter-spacing: 0.05em;
    margin-bottom: 12px;
  }
  .stock-rows {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .stock-row {
    display: flex;
    justify-content: space-between;
    padding: 12px;
    background-color: var(--vessel-light);
    border-radius: var(--radius-md);
    font-size: 13px;
  }
  .stock-row.border-total {
    border-top: 2px solid rgba(0, 81, 213, 0.15);
  }

  .timeline {
    position: relative;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .timeline::before {
    content: '';
    position: absolute;
    left: 4px;
    top: 6px;
    bottom: 6px;
    width: 2px;
    background-color: var(--border-subtle);
  }
  .timeline-item {
    position: relative;
  }
  .timeline-item::before {
    content: '';
    position: absolute;
    left: -20px;
    top: 5px;
    width: 10px;
    height: 10px;
    border-radius: var(--radius-full);
    background-color: var(--outline-variant);
    border: 2px solid white;
    z-index: 10;
  }
  .active-dot::before {
    background-color: var(--secondary);
    box-shadow: 0 0 0 3px rgba(0, 81, 213, 0.15);
  }
  .success-dot::before {
    background-color: var(--action-green);
  }
  .timeline-title {
    font-size: 12px;
    font-weight: 700;
  }
  .timeline-desc {
    font-size: 11px;
    color: var(--on-surface-variant);
    margin-top: 2px;
  }
  .timeline-time {
    font-size: 10px;
    color: var(--outline);
    margin-top: 4px;
    display: block;
  }

  .sidebar-actions {
    padding: 20px 24px;
    background-color: var(--vessel-light);
    border-top: 1px solid var(--border-subtle);
    display: flex;
    gap: 12px;
  }
</style>
