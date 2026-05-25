<script>
  /**
   * @typedef {Object} SettingsProps
   * @property {import('../types').User | null} currentUser
   */

  /** @type {SettingsProps} */
  let { currentUser = null } = $props();

  /** @type {'erp' | 'whatsapp' | 'gateways'} */
  let activeTab = $state('erp');

  // ERP Tab State
  /** @type {string} */
  let connectorType = $state('Saint Enterprise');
  /** @type {string} */
  let apiKey = $state('vessel_live_pk_8b2190c8a9d12347bc9812');
  /** @type {boolean} */
  let showKey = $state(false);
  /** @type {string} */
  let serverIp = $state('192.168.1.10');
  /** @type {string} */
  let serverPort = $state('8080');
  /** @type {string} */
  let syncFrequency = $state('Every 5 minutes');
  /** @type {boolean} */
  let syncInventory = $state(true);
  /** @type {boolean} */
  let syncPrices = $state(true);
  /** @type {boolean} */
  let syncCustomers = $state(false);
  /** @type {boolean} */
  let syncSales = $state(true);
  /** @type {boolean} */
  let isTestingConnection = $state(false);
  /** @type {string} */
  let testConnectionResult = $state('');
  /** @type {boolean} */
  let isSyncing = $state(false);

  // WhatsApp Tab State
  /** @type {string} */
  let waPhoneNumberId = $state('194882194881923');
  /** @type {string} */
  let waGraphToken = $state('EAAD7bZCQkG48BAO7pZB11ZCDZB12547bZCsZA37H59...[Encrypted]');
  /** @type {string} */
  let waVerifyToken = $state('vessel_verify_token_prod_99218');
  /** @type {boolean} */
  let showWaToken = $state(false);
  /** @type {boolean} */
  let isSavingWa = $state(false);

  // Payment Gateways Tab State
  /** @type {'ramblay' | 'binance'} */
  let selectedGateway = $state('ramblay');
  
  // Ramblay states
  /** @type {string} */
  let ramApiUrl = $state('https://api.ramblay.com/v1');
  /** @type {string} */
  let ramApiKey = $state('pk_ramblay_81b29e00c3b');
  /** @type {string} */
  let ramApiSecret = $state('sh_sec_991823abce81283');
  /** @type {boolean} */
  let ramActive = $state(true);
  /** @type {boolean} */
  let showRamSecret = $state(false);

  // Binance states
  /** @type {string} */
  let binApiUrl = $state('https://api.binance.com/sapi/v1');
  /** @type {string} */
  let binApiKey = $state('pk_binance_99b03120ff9a');
  /** @type {string} */
  let binApiSecret = $state('sh_sec_binance_77812bc881');
  /** @type {boolean} */
  let binActive = $state(false);
  /** @type {boolean} */
  let showBinSecret = $state(false);

  /** @type {boolean} */
  let isSavingGateway = $state(false);

  // Common notification alert
  /** @type {boolean} */
  let showSuccessAlert = $state(false);
  /** @type {string} */
  let successAlertMsg = $state('');

  /**
   * Triggers the success alert display.
   * @param {string} msg
   */
  function triggerSuccessAlert(msg) {
    successAlertMsg = msg;
    showSuccessAlert = true;
    setTimeout(() => {
      showSuccessAlert = false;
    }, 3000);
  }

  /**
   * Tests the ERP connector connection.
   */
  function testConnection() {
    isTestingConnection = true;
    testConnectionResult = '';
    
    setTimeout(() => {
      isTestingConnection = false;
      testConnectionResult = 'Connection successful! Handshake response code 200 OK.';
    }, 1200);
  }

  /**
   * Simulates running a manual synchronization.
   */
  function runManualSync() {
    isSyncing = true;
    
    setTimeout(() => {
      isSyncing = false;
      triggerSuccessAlert('Sincronización completa con Saint ERP. 128 registros reconciliados.');
    }, 1500);
  }

  /**
   * Handles saving the WhatsApp configuration.
   * @param {SubmitEvent} e
   */
  function handleSaveWhatsApp(e) {
    e.preventDefault();
    isSavingWa = true;
    setTimeout(() => {
      isSavingWa = false;
      triggerSuccessAlert('Configuración de WhatsApp guardada y webhook verificado.');
    }, 1000);
  }

  /**
   * Handles saving the gateway configurations.
   * @param {SubmitEvent} e
   */
  function handleSaveGateway(e) {
    e.preventDefault();
    isSavingGateway = true;
    setTimeout(() => {
      isSavingGateway = false;
      triggerSuccessAlert(`Pasarela de pago ${selectedGateway.toUpperCase()} configurada y activa.`);
    }, 1000);
  }

  // Role check computed value
  /** @type {boolean} */
  const hasConfigAccess = $derived(!!currentUser && ['owner', 'tenant_admin', 'system_admin'].includes(currentUser.role));

  /** @type {string} */
  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1';
</script>

<div class="settings-view custom-scrollbar">
  <!-- Success alert overlay -->
  {#if showSuccessAlert}
    <div class="success-reconcile-alert animate-alert" id="success-alert">
      <span class="material-symbols-outlined text-action-green text-[28px]">check_circle</span>
      <div>
        <p class="alert-title">Successful Operation</p>
        <p class="alert-desc">{successAlertMsg}</p>
      </div>
    </div>
  {/if}

  <!-- Header row -->
  <header class="settings-header">
    <div>
      <h2 class="view-title">Settings & Integrations</h2>
      <p class="view-subtitle">Configure ERP synchronization, WhatsApp Meta Cloud, and payment gateways.</p>
    </div>
    
    <div class="sync-badge">
      <span class="pulse-dot"></span>
      <span class="sync-badge-lbl">Service Online</span>
    </div>
  </header>

  <!-- Navigation Tabs -->
  <div class="settings-tabs">
    <button 
      class="tab-btn {activeTab === 'erp' ? 'active' : ''}" 
      onclick={() => activeTab = 'erp'}
    >
      <span class="material-symbols-outlined text-[18px]">sync_alt</span>
      <span>ERP Sync</span>
    </button>

    <button 
      class="tab-btn {activeTab === 'whatsapp' ? 'active' : ''} {!hasConfigAccess ? 'tab-disabled' : ''}" 
      onclick={() => hasConfigAccess && (activeTab = 'whatsapp')}
      title={!hasConfigAccess ? 'Only Owners and Tenant Admins can access' : ''}
    >
      <span class="material-symbols-outlined text-[18px]">chat</span>
      <span>WhatsApp Meta API</span>
      {#if !hasConfigAccess}
        <span class="material-symbols-outlined locked-badge text-[12px]">lock</span>
      {/if}
    </button>

    <button 
      class="tab-btn {activeTab === 'gateways' ? 'active' : ''} {!hasConfigAccess ? 'tab-disabled' : ''}" 
      onclick={() => hasConfigAccess && (activeTab = 'gateways')}
      title={!hasConfigAccess ? 'Only Owners and Tenant Admins can access' : ''}
    >
      <span class="material-symbols-outlined text-[18px]">payments</span>
      <span>Payment Gateways</span>
      {#if !hasConfigAccess}
        <span class="material-symbols-outlined locked-badge text-[12px]">lock</span>
      {/if}
    </button>
  </div>

  <!-- Tab Content Router -->
  <div class="tab-content-wrapper">
    
    <!-- ERP SYNC TAB -->
    {#if activeTab === 'erp'}
      <div class="settings-grid">
        <!-- Main Configuration Panel -->
        <div class="config-panel">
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
                  <button class="visibility-btn" onclick={() => showKey = !showKey} type="button">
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

              <div class="pipeline-item">
                <div class="pipeline-info">
                  <div class="pipeline-icon"><span class="material-symbols-outlined">payments</span></div>
                  <div>
                    <p class="pipeline-name">Prices & Catalog</p>
                    <p class="pipeline-desc">Push price adjustments and new product SKUs</p>
                  </div>
                </div>
                <button class="toggle-switch {syncPrices ? 'on' : ''}" onclick={() => syncPrices = !syncPrices} aria-label="Toggle prices sync">
                  <span class="toggle-handle"></span>
                </button>
              </div>

              <div class="pipeline-item">
                <div class="pipeline-info">
                  <div class="pipeline-icon"><span class="material-symbols-outlined">group</span></div>
                  <div>
                    <p class="pipeline-name">Customer Data</p>
                    <p class="pipeline-desc">Sync CRM profiles with ERP ledger records</p>
                  </div>
                </div>
                <button class="toggle-switch {syncCustomers ? 'on' : ''}" onclick={() => syncCustomers = !syncCustomers} aria-label="Toggle customers sync">
                  <span class="toggle-handle"></span>
                </button>
              </div>

              <div class="pipeline-item">
                <div class="pipeline-info">
                  <div class="pipeline-icon"><span class="material-symbols-outlined">point_of_sale</span></div>
                  <div>
                    <p class="pipeline-name">Sales Reconciliation</p>
                    <p class="pipeline-desc">Automated posting of closed sales to accounting</p>
                  </div>
                </div>
                <button class="toggle-switch {syncSales ? 'on' : ''}" onclick={() => syncSales = !syncSales} aria-label="Toggle sales sync">
                  <span class="toggle-handle"></span>
                </button>
              </div>
            </div>
          </section>
        </div>

        <!-- Sidebar Column -->
        <div class="monitor-column">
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
            </div>
          </section>
        </div>
      </div>
    {/if}

    <!-- WHATSAPP CONFIG TAB -->
    {#if activeTab === 'whatsapp'}
      <div class="settings-single-col">
        <form onsubmit={handleSaveWhatsApp} class="vessel-card">
          <div class="card-header">
            <span class="material-symbols-outlined text-secondary">chat</span>
            <h3>Meta WhatsApp Cloud Channel Setup</h3>
          </div>
          
          <p class="card-description">
            Integrate your business WhatsApp phone number via the Meta Graph Cloud API. This allows Vessel CRM to automatically pull and push customer chat threads in real-time.
          </p>

          <div class="form-group">
            <label class="form-label" for="wa-phone-id">Meta Phone Number ID</label>
            <input 
              type="text" 
              id="wa-phone-id"
              class="form-input" 
              bind:value={waPhoneNumberId} 
              placeholder="e.g. 109288194881023"
              required
            />
            <span class="form-helper">The unique identifier from your WhatsApp Business Manager dashboard.</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="wa-token">Meta Graph API System User Token (Permanent)</label>
            <div class="password-wrapper">
              <input 
                type={showWaToken ? 'text' : 'password'} 
                id="wa-token"
                class="form-input" 
                bind:value={waGraphToken} 
                placeholder="e.g. EAAD..."
                required
              />
              <button class="visibility-btn" type="button" onclick={() => showWaToken = !showWaToken}>
                <span class="material-symbols-outlined text-[18px]">{showWaToken ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
            <span class="form-helper">A permanent token generated for your System User in Business Manager with whatsapp_business_messaging permissions.</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="wa-verify">Webhook Verification Token</label>
            <input 
              type="text" 
              id="wa-verify"
              class="form-input font-data-mono" 
              bind:value={waVerifyToken} 
              placeholder="Custom verification token"
              required
            />
            <span class="form-helper">Pass this verification string when connecting Meta Webhook triggers to `{API_BASE}/webhooks/whatsapp`.</span>
          </div>

          <div class="card-footer">
            <button type="submit" class="btn btn-primary" disabled={isSavingWa}>
              {#if isSavingWa}
                <span class="material-symbols-outlined animate-spin text-[16px]">sync</span>
                <span>Saving Integration...</span>
              {:else}
                <span class="material-symbols-outlined text-[16px]">save</span>
                <span>Save WhatsApp Config</span>
              {/if}
            </button>
          </div>
        </form>
      </div>
    {/if}

    <!-- PAYMENT GATEWAYS TAB -->
    {#if activeTab === 'gateways'}
      <div class="settings-grid">
        <!-- Gateway Selector Sidebar -->
        <div class="gateway-selector-sidebar">
          <button 
            class="gateway-nav-btn {selectedGateway === 'ramblay' ? 'active' : ''}" 
            onclick={() => selectedGateway = 'ramblay'}
            type="button"
          >
            <div class="gateway-nav-lbl">
              <span class="gateway-title">Ramblay C2P Gateway</span>
              <span class="gateway-desc-sub">Local PagoMovil Integration</span>
            </div>
            {#if ramActive}
              <span class="active-badge-dot"></span>
            {/if}
          </button>

          <button 
            class="gateway-nav-btn {selectedGateway === 'binance' ? 'active' : ''}" 
            onclick={() => selectedGateway = 'binance'}
            type="button"
          >
            <div class="gateway-nav-lbl">
              <span class="gateway-title">Binance Pay</span>
              <span class="gateway-desc-sub">Crypto Payments Protocol</span>
            </div>
            {#if binActive}
              <span class="active-badge-dot"></span>
            {/if}
          </button>
        </div>

        <!-- Selected Gateway Form Panel -->
        <div class="gateway-config-form">
          {#if selectedGateway === 'ramblay'}
            <form onsubmit={handleSaveGateway} class="vessel-card">
              <div class="card-header-flex">
                <div class="card-header">
                  <span class="material-symbols-outlined text-secondary">payments</span>
                  <h3>Ramblay C2P Gateway Config</h3>
                </div>
                <button 
                  type="button" 
                  class="toggle-switch {ramActive ? 'on' : ''}" 
                  onclick={() => ramActive = !ramActive}
                  aria-label="Toggle Ramblay gateway"
                >
                  <span class="toggle-handle"></span>
                </button>
              </div>

              <div class="form-group">
                <label class="form-label" for="ram-url">Ramblay API Gateway URL</label>
                <input 
                  type="url" 
                  id="ram-url"
                  class="form-input" 
                  bind:value={ramApiUrl} 
                  required
                />
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="ram-key">API Client Key</label>
                  <input 
                    type="text" 
                    id="ram-key"
                    class="form-input font-data-mono" 
                    bind:value={ramApiKey} 
                    required
                  />
                </div>
                <div class="form-group">
                  <label class="form-label" for="ram-secret">API Secret Token</label>
                  <div class="password-wrapper">
                    <input 
                      type={showRamSecret ? 'text' : 'password'} 
                      id="ram-secret"
                      class="form-input font-data-mono" 
                      bind:value={ramApiSecret} 
                      required
                    />
                    <button class="visibility-btn" type="button" onclick={() => showRamSecret = !showRamSecret}>
                      <span class="material-symbols-outlined text-[18px]">{showRamSecret ? 'visibility_off' : 'visibility'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div class="card-footer">
                <button type="submit" class="btn btn-primary" disabled={isSavingGateway}>
                  {#if isSavingGateway}
                    <span class="material-symbols-outlined animate-spin text-[16px]">sync</span>
                    <span>Saving...</span>
                  {:else}
                    <span class="material-symbols-outlined text-[16px]">save</span>
                    <span>Save Ramblay Config</span>
                  {/if}
                </button>
              </div>
            </form>
          {/if}

          {#if selectedGateway === 'binance'}
            <form onsubmit={handleSaveGateway} class="vessel-card">
              <div class="card-header-flex">
                <div class="card-header">
                  <span class="material-symbols-outlined text-secondary">currency_bitcoin</span>
                  <h3>Binance Pay Gateway Config</h3>
                </div>
                <button 
                  type="button" 
                  class="toggle-switch {binActive ? 'on' : ''}" 
                  onclick={() => binActive = !binActive}
                  aria-label="Toggle Binance gateway"
                >
                  <span class="toggle-handle"></span>
                </button>
              </div>

              <div class="form-group">
                <label class="form-label" for="bin-url">Binance Pay Merchant API Endpoint</label>
                <input 
                  type="url" 
                  id="bin-url"
                  class="form-input" 
                  bind:value={binApiUrl} 
                  required
                />
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="bin-key">Merchant API Key</label>
                  <input 
                    type="text" 
                    id="bin-key"
                    class="form-input font-data-mono" 
                    bind:value={binApiKey} 
                    required
                  />
                </div>
                <div class="form-group">
                  <label class="form-label" for="bin-secret">Merchant Secret Key</label>
                  <div class="password-wrapper">
                    <input 
                      type={showBinSecret ? 'text' : 'password'} 
                      id="bin-secret"
                      class="form-input font-data-mono" 
                      bind:value={binApiSecret} 
                      required
                    />
                    <button class="visibility-btn" type="button" onclick={() => showBinSecret = !showBinSecret}>
                      <span class="material-symbols-outlined text-[18px]">{showBinSecret ? 'visibility_off' : 'visibility'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div class="card-footer">
                <button type="submit" class="btn btn-primary" disabled={isSavingGateway}>
                  {#if isSavingGateway}
                    <span class="material-symbols-outlined animate-spin text-[16px]">sync</span>
                    <span>Saving...</span>
                  {:else}
                    <span class="material-symbols-outlined text-[16px]">save</span>
                    <span>Save Binance Config</span>
                  {/if}
                </button>
              </div>
            </form>
          {/if}
        </div>
      </div>
    {/if}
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
    gap: 20px;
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
  }
  
  .animate-alert {
    animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }

  @keyframes slideUp {
    from { transform: translate(-50%, 20px); opacity: 0; }
    to { transform: translate(-50%, 0); opacity: 1; }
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
    color: var(--vessel-navy);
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

  /* Navigation Tabs */
  .settings-tabs {
    display: flex;
    gap: 8px;
    border-bottom: 1px solid var(--border-subtle);
    padding-bottom: 1px;
  }

  .tab-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 18px;
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    color: var(--on-surface-variant);
    transition: all 0.2s;
  }

  .tab-btn:hover:not(.tab-disabled) {
    color: var(--on-surface);
    border-bottom-color: var(--outline-variant);
  }

  .tab-btn.active {
    color: var(--secondary);
    border-bottom-color: var(--secondary);
  }

  .tab-disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .locked-badge {
    color: var(--outline);
    margin-left: 4px;
  }

  .tab-content-wrapper {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
  }

  /* Settings single column layout */
  .settings-single-col {
    max-width: 680px;
    width: 100%;
  }

  .card-description {
    font-size: 13px;
    color: var(--on-surface-variant);
    line-height: 1.5;
    margin-top: -8px;
    margin-bottom: 8px;
  }

  .form-helper {
    font-size: 11px;
    color: var(--outline);
    margin-top: 4px;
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
    border-color: var(--outline-variant);
  }
  .card-header {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .card-header h3 {
    font-size: 14px;
    font-weight: 700;
    color: var(--vessel-navy);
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
    color: var(--outline-variant);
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
  
  .log-body {
    display: flex;
    flex-direction: column;
    gap: 2px;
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

  /* Gateway configuration styles */
  .gateway-selector-sidebar {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .gateway-nav-btn {
    background: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
    text-align: left;
    transition: all 0.2s;
  }

  .gateway-nav-btn:hover {
    border-color: var(--outline-variant);
  }

  .gateway-nav-btn.active {
    border-color: var(--secondary);
    box-shadow: 0 4px 6px -1px rgba(0, 81, 213, 0.05);
  }

  .gateway-nav-lbl {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .gateway-title {
    font-size: 13px;
    font-weight: 700;
    color: var(--vessel-navy);
  }

  .gateway-desc-sub {
    font-size: 11px;
    color: var(--on-surface-variant);
  }

  .active-badge-dot {
    width: 8px;
    height: 8px;
    background-color: var(--action-green);
    border-radius: 99px;
  }

  .gateway-config-form {
    display: flex;
    flex-direction: column;
  }
</style>
