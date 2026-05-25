<script lang="ts">
  import type { User } from '../models/user';

  interface CatalogProps {
    currentUser?: User | null;
    activeTenantId?: string;
  }

  let { currentUser = null, activeTenantId = "" }: CatalogProps = $props();

  // Fallback to localStorage if currentUser is not passed
  let localUser: User | null = null;
  const auth = localStorage.getItem("vessel_auth");
  if (auth) {
    try {
      localUser = JSON.parse(auth).user;
    } catch (e) {}
  }

  const user = $derived(currentUser || localUser);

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
  let products = $state<CatalogProduct[]>([]);
  let stats = $state<{
    total_products: number;
    active_products: number;
    low_stock_products: number;
    out_of_stock: number;
    total_categories: number;
  }>({
    total_products: 0,
    active_products: 0,
    low_stock_products: 0,
    out_of_stock: 0,
    total_categories: 0
  });

  interface ActivityLog {
    id: string;
    title: string;
    desc: string;
    time: string;
    status: 'active' | 'success' | 'neutral';
  }

  let productActivity = $state<ActivityLog[]>([]);
  let isLoading = $state<boolean>(false);
  let isActivityLoading = $state<boolean>(false);

  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1';

  /**
   * Get headers for authenticated API requests
   */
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

  /**
   * HTTP Client Utility
   */
  async function apiCall(path: string, options: RequestInit = {}): Promise<any> {
    const mergedHeaders = new Headers(getHeaders());
    if (options.headers) {
      new Headers(options.headers).forEach((value, key) => {
        mergedHeaders.set(key, value);
      });
    }

    let url = `${API_BASE}${path}`;

    // Handle System Admin tenant override if activeTenantId is set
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

  /**
   * Fetch products matching query
   */
  async function fetchProducts(search: string = ''): Promise<void> {
    isLoading = true;
    try {
      const res = await apiCall(`/catalog/products?search=${encodeURIComponent(search)}`);
      if (res && res.data) {
        products = res.data.map((p: any) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          stock: p.stock,
          category: p.category_name || p.category_id || 'General',
          sku: p.sku,
          lowStock: p.low_stock ?? (p.stock <= 10),
          image: p.image_url || 'https://lh3.googleusercontent.com/aida-public/AB6AXuCDcVZDjz5981HmGg6HPWmS_nHxzMJkpGFa6tJhIJwrBVYhI6IQ50aeQndH-1WfhjW3rRlYtV_bKXdI22Ddh5LnLHvfzaj-LjsGqlZ4SI9E717PDuGyI4jRtYjtGjWSyaePmuiXsckmsredkDWyyBHkkJ_-fxehKEbfbtmaaDNaz-S1FWEubUE009ThBmWb3pp66hiY4oyID6hkFfHlN1iPOYacBwCyVTPicWGdYH-OA8DJwkr4cQ61jw907idE01rADuFuxItht_s'
        }));
      }
    } catch (e) {
      console.error('Failed to fetch products:', e);
      products = [];
    } finally {
      isLoading = false;
    }
  }

  /**
   * Fetch stats for header cards
   */
  async function fetchStats(): Promise<void> {
    try {
      const res = await apiCall('/catalog/stats');
      if (res) {
        stats = {
          total_products: res.total_products ?? 0,
          active_products: res.active_products ?? 0,
          low_stock_products: res.low_stock_products ?? 0,
          out_of_stock: res.out_of_stock ?? 0,
          total_categories: res.total_categories ?? 0
        };
      }
    } catch (e) {
      console.error('Failed to fetch stats:', e);
    }
  }

  /**
   * Fetch audit activity for selected product
   */
  async function fetchActivity(productId: string): Promise<void> {
    isActivityLoading = true;
    try {
      const res = await apiCall(`/catalog/products/${productId}/activity?limit=20`);
      if (res && Array.isArray(res)) {
        productActivity = res.map((log: any) => {
          let status: 'active' | 'success' | 'neutral' = 'neutral';
          const actionLower = (log.action || '').toLowerCase();
          const descLower = (log.description || '').toLowerCase();

          if (descLower.includes('error') || descLower.includes('fail') || actionLower.includes('fail')) {
            status = 'neutral';
          } else if (descLower.includes('sync') || descLower.includes('update') || actionLower.includes('sync')) {
            status = 'success';
          } else if (descLower.includes('reserve') || descLower.includes('order') || actionLower.includes('reserve')) {
            status = 'active';
          }

          let timeFormatted = 'N/A';
          if (log.created_at) {
            try {
              const d = new Date(log.created_at);
              timeFormatted = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            } catch (e) {}
          }

          return {
            id: log.id || Math.random().toString(),
            title: log.action || 'Product Updated',
            desc: log.description || '',
            time: timeFormatted,
            status
          };
        });
      } else {
        productActivity = [];
      }
    } catch (e) {
      console.warn('Failed to fetch activity logs:', e);
      productActivity = [];
    } finally {
      isActivityLoading = false;
    }
  }

  function openDetail(product: CatalogProduct): void {
    selectedProduct = product;
    isDetailPanelOpen = true;
  }

  function closeDetail(): void {
    isDetailPanelOpen = false;
  }

  // Reactive Effect: Reload catalog data when activeTenantId changes
  $effect(() => {
    const tenant = activeTenantId;
    fetchStats();
  });

  // Reactive Effect: Fetch products on search or tenant change
  $effect(() => {
    const query = searchQuery;
    const tenant = activeTenantId;
    fetchProducts(query);
  });

  // Reactive Effect: Fetch activity logs when product is selected
  $effect(() => {
    if (selectedProduct) {
      fetchActivity(selectedProduct.id);
    }
  });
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
      <span class="stat-lbl">Total Products</span>
      <span class="stat-val">{stats.total_products}</span>
      <span class="stat-trend trend-info">
        <span class="material-symbols-outlined text-[14px]">info</span> {stats.active_products} Active Products
      </span>
    </div>
    <div class="stat-card">
      <span class="stat-lbl">Low Stock Alerts</span>
      <span class="stat-val val-warning">{stats.low_stock_products}</span>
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
    {#if isLoading}
      <div class="loading-container">
        <span class="material-symbols-outlined animate-spin text-[32px] text-secondary">sync</span>
        <p>Loading catalog products...</p>
      </div>
    {:else if products.length === 0}
      <div class="empty-container">
        <span class="material-symbols-outlined text-[48px] text-outline-variant">inventory_2</span>
        <p>No products found matching your search.</p>
      </div>
    {:else}
      <div class="bento-grid">
        {#each products as prod}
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
    {/if}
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
              <span class="font-bold">{selectedProduct.stock} Units</span>
            </div>
            <div class="stock-row">
              <span>Reserved in Chats</span>
              <span class="text-warning font-bold">0 Units</span>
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
          {#if isActivityLoading}
            <div class="activity-loading">
              <span class="material-symbols-outlined animate-spin text-[16px] text-secondary">sync</span>
              <span>Loading activity log...</span>
            </div>
          {:else if productActivity.length === 0}
            <p class="empty-activity-text">No recent activity logs found for this product.</p>
          {:else}
            <div class="timeline">
              {#each productActivity as log}
                <div class="timeline-item {log.status}-dot">
                  <p class="timeline-title">{log.title}</p>
                  <p class="timeline-desc">{log.desc}</p>
                  <span class="timeline-time font-data-mono">{log.time}</span>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>

      <div class="sidebar-actions">
        <button class="btn btn-ghost flex-grow" onclick={closeDetail}>Close View</button>
        <button class="btn btn-primary flex-grow" onclick={() => selectedProduct && fetchActivity(selectedProduct.id)} disabled={isActivityLoading}>
          {#if isActivityLoading}
            <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Updating...
          {:else}
            Manual Refresh
          {/if}
        </button>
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

  .loading-container, .empty-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    gap: 12px;
    color: var(--on-surface-variant);
    font-size: 14px;
    width: 100%;
  }

  .activity-loading {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--on-surface-variant);
    padding: 8px 0;
  }

  .empty-activity-text {
    font-size: 12px;
    color: var(--outline);
    font-style: italic;
    padding: 8px 0;
  }

  .animate-spin {
    animation: spin 1s linear infinite;
    display: inline-block;
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
</style>
