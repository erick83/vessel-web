<script>
  let connectorType = $state('Saint Enterprise');
  let apiKey = $state('vessel_live_pk_8b2190c8a9d12347bc9812');
  let showKey = $state(false);
  let serverIp = $state('192.168.1.10');
  let serverPort = $state('8080');
  let syncFrequency = $state('Every 5 minutes');

  // Toggle states
  let syncInventory = $state(true);
  let syncPrices = $state(true);
  let syncCustomers = $state(false);
  let syncSales = $state(true);

  // Connection testing states
  let isTestingConnection = $state(false);
  let testConnectionResult = $state('');

  // Manual sync simulation
  let isSyncing = $state(false);
  let showSuccessAlert = $state(false);

  function testConnection() {
    isTestingConnection = true;
    testConnectionResult = '';
    
    setTimeout(() => {
      isTestingConnection = false;
      testConnectionResult = 'Connection successful! Handshake response code 200 OK.';
    }, 1500);
  }

  function runManualSync() {
    isSyncing = true;
    
    setTimeout(() => {
      isSyncing = false;
      showSuccessAlert = true;
      
      setTimeout(() => {
        showSuccessAlert = false;
      }, 4000);
    }, 2000);
  }
</script>

<div class="settings-view custom-scrollbar">
  <!-- Success alert overlay -->
  {#if showSuccessAlert}
    <div class="success-reconcile-alert" id="success-alert">
      <span class="material-symbols-outlined text-action-green text-[28px]">check_circle</span>
      <div>
        <p class="alert-title">Sincronización Exitosa</p>
        <p class="alert-desc">Sincronización completa con Saint ERP. 128 registros reconciliados.</p>
      </div>
    </div>
  {/if}

  <!-- Header row -->
  <header class="settings-header">
    <div>
      <h2 class="view-title">ERP Sync Settings</h2>
      <p class="view-subtitle">Manage local server connections and cloud synchronization rules.</p>
    </div>
    
    <div class="sync-badge">
      <span class="pulse-dot"></span>
      <span class="sync-badge-lbl">Service Active</span>
    </div>
  </header>

  <!-- Split Grid Layout -->
  <div class="settings-grid">
    <!-- Main Configuration Panel -->
    <div class="config-panel">
      <!-- Connection card -->
      <section class="vessel-card">
        <div class="card-header">
          <span class="material-symbols-outlined text-secondary">settings_remote</span>
          <h3>Connection Configuration</h3>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <span class="form-label">ERP Connector Type</span>
            <select class="form-select" bind:value={connectorType}>
              <option>Saint Enterprise</option>
              <option>Profit Plus</option>
              <option>Custom SQL Connector</option>
            </select>
          </div>
          <div class="form-group">
            <span class="form-label">Windows Connector API Key</span>
            <div class="password-wrapper">
              <input 
                type={showKey ? 'text' : 'password'} 
                class="form-input" 
                bind:value={apiKey} 
              />
              <button class="visibility-btn" onclick={() => showKey = !showKey}>
                <span class="material-symbols-outlined text-[18px]">{showKey ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <span class="form-label">Local Server IP</span>
            <input type="text" class="form-input" bind:value={serverIp} placeholder="192.168.1.10" />
          </div>
          <div class="form-group">
            <span class="form-label">Port</span>
            <input type="text" class="form-input" bind:value={serverPort} placeholder="8080" />
          </div>
        </div>

        {#if testConnectionResult}
          <div class="test-connection-result success">
            <span>{testConnectionResult}</span>
          </div>
        {/if}

        <div class="card-footer">
          <button class="btn btn-ghost" onclick={testConnection} disabled={isTestingConnection}>
            {#if isTestingConnection}
              <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Testing...
            {:else}
              Test Connection
            {/if}
          </button>
        </div>
      </section>

      <!-- Sync pipelines selection -->
      <section class="vessel-card">
        <div class="card-header-flex">
          <div class="card-header">
            <span class="material-symbols-outlined text-secondary">sync_alt</span>
            <h3>Sync Rules</h3>
          </div>
          <div class="frequency-wrapper">
            <label class="form-label" for="sync-frequency-select">Frequency:</label>
            <select id="sync-frequency-select" class="form-select-sm" bind:value={syncFrequency}>
              <option>Every 5 minutes</option>
              <option>Every 15 minutes</option>
              <option>Every 1 hour</option>
              <option>Daily at 12:00 AM</option>
            </select>
          </div>
        </div>

        <div class="pipelines-list">
          <!-- Item 1 -->
          <div class="pipeline-item">
            <div class="pipeline-info">
              <div class="pipeline-icon"><span class="material-symbols-outlined">inventory</span></div>
              <div>
                <p class="pipeline-name">Inventory Synchronization</p>
                <p class="pipeline-desc">Update stock levels across all branches</p>
              </div>
            </div>
            <button class="toggle-switch {syncInventory ? 'on' : ''}" onclick={() => syncInventory = !syncInventory} aria-label="Toggle inventory sync">
              <span class="toggle-handle"></span>
            </button>
          </div>

          <!-- Item 2 -->
          <div class="pipeline-item">
            <div class="pipeline-info">
              <div class="pipeline-icon"><span class="material-symbols-outlined">payments</span></div>
              <div>
                <p class="pipeline-name">Prices & Catalog</p>
                <p class="pipeline-desc">Push price adjustments and new product SKUs</p>
              </div>
            </div>
            <button class="toggle-switch {syncPrices ? 'on' : ''}" onclick={() => syncPrices = !syncPrices} aria-label="Toggle prices and catalog sync">
              <span class="toggle-handle"></span>
            </button>
          </div>

          <!-- Item 3 -->
          <div class="pipeline-item">
            <div class="pipeline-info">
              <div class="pipeline-icon"><span class="material-symbols-outlined">group</span></div>
              <div>
                <p class="pipeline-name">Customer Data</p>
                <p class="pipeline-desc">Sync CRM profiles with ERP ledger records</p>
              </div>
            </div>
            <button class="toggle-switch {syncCustomers ? 'on' : ''}" onclick={() => syncCustomers = !syncCustomers} aria-label="Toggle customer data sync">
              <span class="toggle-handle"></span>
            </button>
          </div>

          <!-- Item 4 -->
          <div class="pipeline-item">
            <div class="pipeline-info">
              <div class="pipeline-icon"><span class="material-symbols-outlined">point_of_sale</span></div>
              <div>
                <p class="pipeline-name">Sales Reconciliation</p>
                <p class="pipeline-desc">Automated posting of closed sales to accounting</p>
              </div>
            </div>
            <button class="toggle-switch {syncSales ? 'on' : ''}" onclick={() => syncSales = !syncSales} aria-label="Toggle sales reconciliation sync">
              <span class="toggle-handle"></span>
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- Sidebar Column -->
    <div class="monitor-column">
      <!-- Sync health dashboard -->
      <section class="vessel-card health-banner">
        <h3 class="health-lbl">Sync Health Monitoring</h3>
        
        <div class="health-stats">
          <div class="health-row">
            <span class="stat-lbl-light">Last Successful Sync</span>
            <span class="stat-val-light font-data-mono">14:05:22 <span class="lbl-small">Today</span></span>
          </div>
          
          <div class="health-grid-2">
            <div>
              <span class="stat-lbl-light">Pending Deltas</span>
              <span class="stat-val-light font-data-mono">128 <span class="lbl-small">records</span></span>
            </div>
            <div>
              <span class="stat-lbl-light">Error Rate</span>
              <span class="stat-val-light font-bold text-warning font-data-mono">0.04%</span>
            </div>
          </div>
        </div>

        <button class="btn btn-primary w-full btn-manual-sync" onclick={runManualSync} disabled={isSyncing}>
          {#if isSyncing}
            <span class="material-symbols-outlined animate-spin text-[18px]">sync</span> Synchronizing...
          {:else}
            <span class="material-symbols-outlined text-[18px]">play_arrow</span> Run Manual Sync
          {/if}
        </button>
      </section>

      <!-- Recent logs -->
      <section class="vessel-card logs-card">
        <div class="logs-header">
          <h3 class="logs-title">Recent Events</h3>
          <button class="logs-view-all">View All</button>
        </div>

        <div class="logs-list">
          <div class="log-item">
            <span class="log-dot success"></span>
            <div class="log-body">
              <p class="log-title">Inventory Sync Completed</p>
              <p class="log-desc">842 items updated across branches.</p>
              <span class="log-time font-data-mono">2m ago</span>
            </div>
          </div>
          <div class="log-item">
            <span class="log-dot success"></span>
            <div class="log-body">
              <p class="log-title">Payment Status Fetch</p>
              <p class="log-desc">Verified 12 pending webhook transactions.</p>
              <span class="log-time font-data-mono">15m ago</span>
            </div>
          </div>
          <div class="log-item">
            <span class="log-dot error"></span>
            <div class="log-body text-error">
              <p class="log-title font-bold">API Connection Timeout</p>
              <p class="log-desc">Retrying connection to 192.168.1.10:8080</p>
              <span class="log-time font-data-mono">42m ago</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Cloud status card -->
      <div class="cloud-status-card">
        <div class="cloud-img-box">
          <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuAmvDywM6S-55dTJw0cIuqUB1Oxd1hhEqL7BzSQ1q-eSLl8WMjrQm1uj4SV8YZqO3rb9JQZrR_KPX4dxOzh2XNPJ9DpoY0jh16OdwcQC6AmLQv2K7PfJAfZjyVaQCMmbc4oE-mHzCqN0dVCPn827TU2dYvIT-5u2QEIlQXxTPv8br1MSfred5Th37GwYJSu_ERb_FyQnTK_bWKW7mo5hdJqYthCaABxi-GARTVGpxtjpixozcHwEvex-M53gW2qbrW637mLC80tkN4" alt="Data Center" class="cloud-img" />
          <div class="cloud-gradient"></div>
          <p class="cloud-lbl">Cloud Gateway Status</p>
        </div>
        <div class="cloud-footer">
          <div class="cloud-uptime">
            <span class="material-symbols-outlined text-[16px] text-action-green">check_circle</span>
            <span>99.9% Uptime</span>
          </div>
          <span class="cloud-zone font-data-mono">Miami-SEC-01</span>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .settings-view {
    padding: var(--margin-desktop);
    overflow-y: auto;
    height: 100%;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    gap: 24px;
    background-color: var(--vessel-light);
    position: relative;
  }

  /* Success alert overlay */
  .success-reconcile-alert {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    background-color: white;
    box-shadow: 0 10px 25px rgba(0,0,0,0.1);
    border-top: 4px solid var(--action-green);
    border-radius: var(--radius-lg);
    padding: 16px 24px;
    z-index: 100;
    display: flex;
    align-items: center;
    gap: 16px;
    animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .alert-title {
    font-size: 13px;
    font-weight: 700;
  }
  .alert-desc {
    font-size: 11px;
    color: var(--on-surface-variant);
    margin-top: 2px;
  }

  .settings-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .view-title {
    font-size: 20px;
    font-weight: 700;
  }
  .view-subtitle {
    font-size: 13px;
    color: var(--on-surface-variant);
  }
  .sync-badge {
    display: flex;
    align-items: center;
    gap: 8px;
    background-color: var(--success-surface);
    border: 1px solid rgba(16, 185, 129, 0.2);
    padding: 6px 16px;
    border-radius: var(--radius-full);
  }
  .sync-badge-lbl {
    font-size: 12px;
    font-weight: 600;
    color: var(--action-green);
  }

  /* Grid details */
  .settings-grid {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 20px;
  }
  .config-panel {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .vessel-card {
    background-color: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    transition: all 0.2s;
  }
  .vessel-card:hover {
    border-color: var(--secondary);
  }
  .card-header {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .card-header h3 {
    font-size: 14px;
    font-weight: 700;
  }
  .card-header .material-symbols-outlined {
    font-size: 20px;
  }

  .form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .password-wrapper {
    position: relative;
    width: 100%;
  }
  .visibility-btn {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    cursor: pointer;
    color: var(--on-surface-variant);
  }
  .card-footer {
    display: flex;
    justify-content: flex-end;
    border-top: 1px solid var(--border-subtle);
    padding-top: 16px;
  }

  .test-connection-result {
    padding: 10px 14px;
    border-radius: var(--radius-md);
    font-size: 12px;
    background-color: var(--success-surface);
    color: var(--action-green);
    border: 1px solid rgba(16, 185, 129, 0.15);
  }

  /* Sync Rules layout */
  .card-header-flex {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .frequency-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .frequency-wrapper .form-label {
    margin-bottom: 0;
  }
  .form-select-sm {
    padding: 6px 12px;
    border: 1px solid var(--border-subtle);
    background-color: var(--vessel-light);
    border-radius: var(--radius-md);
    font-size: 12px;
    font-weight: 700;
    outline: none;
  }

  .pipelines-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .pipeline-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background-color: var(--vessel-light);
    padding: 16px;
    border-radius: var(--radius-lg);
    border: 1px solid rgba(226, 232, 240, 0.5);
  }
  .pipeline-info {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .pipeline-icon {
    width: 40px;
    height: 40px;
    background-color: white;
    border: 1px solid var(--border-subtle);
    box-shadow: 0 1px 2px rgba(0,0,0,0.02);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-md);
    color: var(--secondary);
  }
  .pipeline-name {
    font-size: 13px;
    font-weight: 700;
  }
  .pipeline-desc {
    font-size: 11px;
    color: var(--on-surface-variant);
    margin-top: 2px;
  }

  /* Toggle Switch */
  .toggle-switch {
    width: 44px;
    height: 24px;
    background-color: var(--outline-variant);
    border-radius: var(--radius-full);
    border: none;
    position: relative;
    cursor: pointer;
    transition: background-color 0.2s;
  }
  .toggle-switch.on {
    background-color: var(--secondary);
  }
  .toggle-handle {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 18px;
    height: 18px;
    background-color: white;
    border-radius: var(--radius-full);
    transition: transform 0.2s;
    box-shadow: 0 1px 3px rgba(0,0,0,0.15);
  }
  .toggle-switch.on .toggle-handle {
    transform: translateX(20px);
  }

  /* Sidebar Monitor Column */
  .monitor-column {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .health-banner {
    background-color: var(--vessel-navy);
    border: none;
    color: white;
    padding: 24px;
    box-shadow: 0 10px 15px -3px rgba(30, 41, 59, 0.1);
  }
  .health-banner:hover {
    border-color: transparent;
  }
  .health-lbl {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--secondary-fixed-dim);
    letter-spacing: 0.05em;
  }
  .health-stats {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin: 16px 0;
  }
  .stat-lbl-light {
    font-size: 11px;
    opacity: 0.7;
    display: block;
  }
  .stat-val-light {
    font-size: 18px;
    font-weight: 700;
    margin-top: 4px;
    display: block;
  }
  .stat-val-light .lbl-small {
    font-size: 11px;
    font-weight: 400;
    opacity: 0.6;
    margin-left: 4px;
  }
  .health-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  .btn-manual-sync {
    background-color: var(--secondary);
    border-color: transparent;
    color: white;
  }
  .btn-manual-sync:hover {
    background-color: var(--secondary-hover);
  }

  /* Rotation keyframes for sync icon */
  .animate-spin {
    animation: spin 1.2s linear infinite;
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  /* Logs */
  .logs-card {
    gap: 16px;
  }
  .logs-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .logs-title {
    font-size: 13px;
    font-weight: 700;
  }
  .logs-view-all {
    border: none;
    background: none;
    font-size: 11px;
    font-weight: 700;
    color: var(--secondary);
    cursor: pointer;
  }
  .logs-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .log-item {
    display: flex;
    gap: 12px;
  }
  .log-dot {
    width: 6px;
    height: 6px;
    border-radius: var(--radius-full);
    margin-top: 5px;
    flex-shrink: 0;
  }
  .log-dot.success { background-color: var(--action-green); }
  .log-dot.error { background-color: var(--status-error); }
  
  .log-body {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .log-body.text-error {
    color: var(--status-error);
  }
  .log-title {
    font-size: 12px;
    font-weight: 700;
  }
  .log-desc {
    font-size: 11px;
    color: var(--on-surface-variant);
  }
  .log-time {
    font-size: 10px;
    color: var(--outline-variant);
    margin-top: 2px;
  }

  /* Cloud Card */
  .cloud-status-card {
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    overflow: hidden;
    background-color: white;
  }
  .cloud-img-box {
    position: relative;
    height: 120px;
    overflow: hidden;
  }
  .cloud-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .cloud-gradient {
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, var(--vessel-navy) 0%, transparent 100%);
  }
  .cloud-lbl {
    position: absolute;
    bottom: 12px;
    left: 16px;
    color: white;
    font-size: 13px;
    font-weight: 700;
  }
  .cloud-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background-color: var(--vessel-light);
    font-size: 11px;
  }
  .cloud-uptime {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--on-surface-variant);
  }
  .cloud-zone {
    color: var(--secondary);
    font-weight: 600;
  }
</style>
