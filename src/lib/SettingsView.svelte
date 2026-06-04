<script lang="ts">
  import { onMount } from 'svelte';
  import type { User } from '../models/user';
  import { getStoredSession } from '$lib/auth.svelte';

  interface SettingsProps {
    currentUser?: User | null;
    activeTenantId?: string;
  }

  let { currentUser = null, activeTenantId = '' }: SettingsProps = $props();

  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1';

  async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
    const session = getStoredSession();
    const token = session?.token;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (options.headers) Object.assign(headers, options.headers as Record<string, string>);

    let url = `${API_BASE}${path}`;
    if (currentUser?.role === 'system_admin' && activeTenantId) {
      url += (url.includes('?') ? '&' : '?') + `tenant_id=${activeTenantId}`;
    }

    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      let msg = `Request failed: ${res.status}`;
      try { const body = await res.json(); msg = body?.error?.message || msg; } catch {}
      throw new Error(msg);
    }
    if (res.status === 204) return undefined as T;
    return res.json();
  }

  let activeTab = $state<'erp' | 'whatsapp' | 'gateways'>('erp');

  const hasConfigAccess = $derived<boolean>(!!currentUser && ['owner', 'tenant_admin', 'system_admin'].includes(currentUser.role));
  const serviceOnline = $derived<boolean>(erpHealth !== null);

  let showSuccessAlert = $state<boolean>(false);
  let successAlertMsg = $state<string>('');
  let showErrorAlert = $state<boolean>(false);
  let errorAlertMsg = $state<string>('');

  function triggerSuccessAlert(msg: string): void {
    successAlertMsg = msg;
    showSuccessAlert = true;
    setTimeout(() => { showSuccessAlert = false; }, 3000);
  }

  function triggerErrorAlert(msg: string): void {
    errorAlertMsg = msg;
    showErrorAlert = true;
    setTimeout(() => { showErrorAlert = false; }, 3000);
  }

  // ======================================================================
  // ERP TAB
  // ======================================================================
  let erpLoading = $state<boolean>(true);
  let erpSaving = $state<boolean>(false);
  let erpSavingPipelines = $state<boolean>(false);
  let erpError = $state<string>('');

  let connectorType = $state<string>('saint');
  let apiKey = $state<string>('');
  let showKey = $state<boolean>(false);
  let serverIp = $state<string>('');
  let serverPort = $state<string>('');
  let syncFrequency = $state<number>(5);
  let syncInventory = $state<boolean>(true);
  let syncPrices = $state<boolean>(true);
  let syncCustomers = $state<boolean>(false);
  let syncSales = $state<boolean>(true);

  let isTestingConnection = $state<boolean>(false);
  let testConnectionResult = $state<string>('');
  let testConnectionError = $state<boolean>(false);

  let isSyncing = $state<boolean>(false);

  let erpHealth = $state<{ last_sync_at: string; pending_deltas: number; error_rate: number; uptime: string } | null>(null);
  let erpLogs = $state<any[]>([]);
  let erpLogsPage = $state<number>(1);
  let erpLogsTotal = $state<number>(0);

  async function loadErpConfig(): Promise<void> {
    erpLoading = true;
    erpError = '';
    try {
      const data = await apiFetch<any>('/settings/erp');
      connectorType = data.erp_type || 'saint';
      apiKey = data.api_key || '';
      serverIp = data.server_ip || '';
      serverPort = data.server_port?.toString() || '';
      syncFrequency = data.sync_frequency || 5;
      syncInventory = data.sync_inventory ?? true;
      syncPrices = data.sync_prices ?? true;
      syncCustomers = data.sync_customers ?? false;
      syncSales = data.sync_sales ?? true;
    } catch (err: any) {
      erpError = err.message;
    } finally {
      erpLoading = false;
    }
  }

  async function loadErpHealth(): Promise<void> {
    try {
      const data = await apiFetch<any>('/settings/erp/health');
      erpHealth = {
        last_sync_at: data.last_sync_at || '',
        pending_deltas: data.pending_deltas ?? 0,
        error_rate: data.error_rate ?? 0,
        uptime: data.uptime || '',
      };
    } catch {
      erpHealth = null;
    }
  }

  async function loadErpLogs(): Promise<void> {
    try {
      const data = await apiFetch<any>(`/settings/erp/logs?page=${erpLogsPage}&limit=10`);
      erpLogs = data.data || [];
      erpLogsTotal = data.meta?.total || 0;
    } catch {
      erpLogs = [];
    }
  }

  async function saveErpConfig(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    erpSaving = true;
    erpError = '';
    try {
      await apiFetch('/settings/erp', {
        method: 'PUT',
        body: JSON.stringify({
          erp_type: connectorType,
          api_key: apiKey,
          server_ip: serverIp,
          server_port: parseInt(serverPort) || 0,
          sync_frequency: syncFrequency,
        }),
      });
      triggerSuccessAlert('ERP connection configuration saved.');
    } catch (err: any) {
      triggerErrorAlert(err.message);
    } finally {
      erpSaving = false;
    }
  }

  async function saveErpPipelines(): Promise<void> {
    erpSavingPipelines = true;
    try {
      await apiFetch('/settings/erp/pipelines', {
        method: 'PUT',
        body: JSON.stringify({
          sync_inventory: syncInventory,
          sync_prices: syncPrices,
          sync_customers: syncCustomers,
          sync_sales: syncSales,
        }),
      });
      triggerSuccessAlert('Sync pipelines updated.');
    } catch (err: any) {
      triggerErrorAlert(err.message);
    } finally {
      erpSavingPipelines = false;
    }
  }

  async function testConnection(): Promise<void> {
    isTestingConnection = true;
    testConnectionResult = '';
    testConnectionError = false;
    try {
      const data = await apiFetch<any>('/settings/erp/test', { method: 'POST' });
      testConnectionResult = data.message || 'Connection successful!';
    } catch (err: any) {
      testConnectionResult = err.message;
      testConnectionError = true;
    } finally {
      isTestingConnection = false;
    }
  }

  async function runManualSync(): Promise<void> {
    isSyncing = true;
    try {
      const data = await apiFetch<any>('/settings/erp/sync', { method: 'POST' });
      triggerSuccessAlert(`Sync complete. ${data.records_affected || 0} records reconciled.`);
      await loadErpHealth();
      await loadErpLogs();
    } catch (err: any) {
      triggerErrorAlert(err.message);
    } finally {
      isSyncing = false;
    }
  }

  // ======================================================================
  // WHATSAPP TAB
  // ======================================================================
  let waLoading = $state<boolean>(false);
  let waError = $state<string>('');
  let isSavingWa = $state<boolean>(false);

  let waWabaId = $state<string>('');
  let waPhoneNumberId = $state<string>('');
  let waGraphToken = $state<string>('');
  let showWaToken = $state<boolean>(false);
  let waVerifyToken = $state<string>('');
  let waIsActive = $state<boolean>(true);
  let waHasExistingToken = $state<boolean>(false);

  async function loadMetaConfig(): Promise<void> {
    waLoading = true;
    waError = '';
    try {
      const data = await apiFetch<any>('/settings/meta');
      waWabaId = data.waba_id || '';
      waPhoneNumberId = data.phone_number_id || '';
      waHasExistingToken = !!data.graph_api_token;
      waGraphToken = '';
      waVerifyToken = data.webhook_verify_token || '';
      waIsActive = data.is_active ?? true;
    } catch (err: any) {
      waError = err.message;
    } finally {
      waLoading = false;
    }
  }

  async function handleSaveWhatsApp(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    isSavingWa = true;
    waError = '';
    try {
      const body: Record<string, any> = {
        waba_id: waWabaId,
        phone_number_id: waPhoneNumberId,
        webhook_verify_token: waVerifyToken,
        is_active: waIsActive,
      };
      if (waGraphToken) body.graph_api_token = waGraphToken;
      await apiFetch('/settings/meta', { method: 'PUT', body: JSON.stringify(body) });
      triggerSuccessAlert('WhatsApp configuration saved.');
    } catch (err: any) {
      triggerErrorAlert(err.message);
    } finally {
      isSavingWa = false;
    }
  }

  // ======================================================================
  // PAYMENT GATEWAYS TAB
  // ======================================================================
  let selectedGateway = $state<string>('ramblay');
  let gatewaysLoading = $state<boolean>(false);

  let ramApiUrl = $state<string>('');
  let ramApiKey = $state<string>('');
  let ramApiSecret = $state<string>('');
  let ramActive = $state<boolean>(false);
  let showRamSecret = $state<boolean>(false);
  let ramSaving = $state<boolean>(false);
  let ramHasExistingKey = $state<boolean>(false);
  let ramHasExistingSecret = $state<boolean>(false);

  let binApiUrl = $state<string>('');
  let binApiKey = $state<string>('');
  let binApiSecret = $state<string>('');
  let binActive = $state<boolean>(false);
  let showBinSecret = $state<boolean>(false);
  let binSaving = $state<boolean>(false);
  let binHasExistingKey = $state<boolean>(false);
  let binHasExistingSecret = $state<boolean>(false);

  let pagoApiUrl = $state<string>('');
  let pagoApiKey = $state<string>('');
  let pagoApiSecret = $state<string>('');
  let pagoActive = $state<boolean>(false);
  let showPagoSecret = $state<boolean>(false);
  let pagoSaving = $state<boolean>(false);
  let pagoHasExistingKey = $state<boolean>(false);
  let pagoHasExistingSecret = $state<boolean>(false);

  async function loadGatewayConfig(gateway: string): Promise<void> {
    gatewaysLoading = true;
    try {
      const data = await apiFetch<any>(`/settings/payment-gateway/${gateway}`);
      switch (gateway) {
        case 'ramblay':
          ramApiUrl = data.api_url || '';
          ramHasExistingKey = !!data.api_key;
          ramHasExistingSecret = !!data.api_secret;
          ramApiKey = '';
          ramApiSecret = '';
          ramActive = data.is_active ?? false;
          break;
        case 'binance':
          binApiUrl = data.api_url || '';
          binHasExistingKey = !!data.api_key;
          binHasExistingSecret = !!data.api_secret;
          binApiKey = '';
          binApiSecret = '';
          binActive = data.is_active ?? false;
          break;
        case 'pagoflash':
          pagoApiUrl = data.api_url || '';
          pagoHasExistingKey = !!data.api_key;
          pagoHasExistingSecret = !!data.api_secret;
          pagoApiKey = '';
          pagoApiSecret = '';
          pagoActive = data.is_active ?? false;
          break;
      }
    } catch {} finally {
      gatewaysLoading = false;
    }
  }

  async function handleSaveGateway(e: SubmitEvent, gateway: string): Promise<void> {
    e.preventDefault();
    const setSaving = (v: boolean) => {
      switch (gateway) {
        case 'ramblay': ramSaving = v; break;
        case 'binance': binSaving = v; break;
        case 'pagoflash': pagoSaving = v; break;
      }
    };
    setSaving(true);
    try {
      let body: Record<string, any> = { is_active: false };
      switch (gateway) {
        case 'ramblay':
          body = { api_url: ramApiUrl, is_active: ramActive };
          if (ramApiKey) body.api_key = ramApiKey;
          if (ramApiSecret) body.api_secret = ramApiSecret;
          break;
        case 'binance':
          body = { api_url: binApiUrl, is_active: binActive };
          if (binApiKey) body.api_key = binApiKey;
          if (binApiSecret) body.api_secret = binApiSecret;
          break;
        case 'pagoflash':
          body = { api_url: pagoApiUrl, is_active: pagoActive };
          if (pagoApiKey) body.api_key = pagoApiKey;
          if (pagoApiSecret) body.api_secret = pagoApiSecret;
          break;
      }
      await apiFetch(`/settings/payment-gateway/${gateway}`, { method: 'PUT', body: JSON.stringify(body) });
      triggerSuccessAlert(`${gateway.toUpperCase()} configuration saved.`);
    } catch (err: any) {
      triggerErrorAlert(err.message);
    } finally {
      setSaving(false);
    }
  }

  function isSavingGateway(gateway: string): boolean {
    switch (gateway) {
      case 'ramblay': return ramSaving;
      case 'binance': return binSaving;
      case 'pagoflash': return pagoSaving;
      default: return false;
    }
  }

  function togglePipeline(field: 'syncInventory' | 'syncPrices' | 'syncCustomers' | 'syncSales'): void {
    switch (field) {
      case 'syncInventory': syncInventory = !syncInventory; break;
      case 'syncPrices': syncPrices = !syncPrices; break;
      case 'syncCustomers': syncCustomers = !syncCustomers; break;
      case 'syncSales': syncSales = !syncSales; break;
    }
    saveErpPipelines();
  }

  // --- Load data on tab change ---
  $effect(() => {
    switch (activeTab) {
      case 'erp':
        loadErpConfig();
        loadErpHealth();
        loadErpLogs();
        break;
      case 'whatsapp':
        if (hasConfigAccess) loadMetaConfig();
        break;
      case 'gateways':
        if (hasConfigAccess) loadGatewayConfig('ramblay');
        break;
    }
  });

  $effect(() => {
    if (activeTab === 'gateways' && hasConfigAccess) {
      loadGatewayConfig(selectedGateway);
    }
  });

  function generateApiKey(): void {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const hex = () => Array.from({ length: 16 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    apiKey = `vessel_erp_${hex()}`;
  }

  onMount(() => {
    const handleWs = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (!detail || !detail.event) return;
      switch (detail.event) {
        case 'erp:sync_complete':
          if (activeTab === 'erp') {
            loadErpHealth();
            loadErpLogs();
          }
          break;
      }
    };
    window.addEventListener('vessel-ws', handleWs);
    return () => window.removeEventListener('vessel-ws', handleWs);
  });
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

  <!-- Error alert overlay -->
  {#if showErrorAlert}
    <div class="error-alert-overlay animate-alert" id="error-alert">
      <span class="material-symbols-outlined text-[28px]" style="color: var(--status-error);">error</span>
      <div>
        <p class="alert-title">Operation Failed</p>
        <p class="alert-desc">{errorAlertMsg}</p>
      </div>
    </div>
  {/if}

  <!-- Header row -->
  <header class="settings-header">
    <div>
      <h2 class="view-title">Settings & Integrations</h2>
      <p class="view-subtitle">Configure ERP synchronization, WhatsApp Meta Cloud, and payment gateways.</p>
    </div>
    <div class="sync-badge" class:offline={!serviceOnline}>
      <span class="pulse-dot"></span>
      <span class="sync-badge-lbl">{serviceOnline ? 'ERP Connected' : 'ERP Offline'}</span>
    </div>
  </header>

  <!-- Navigation Tabs -->
  <div class="settings-tabs">
    <button class="tab-btn {activeTab === 'erp' ? 'active' : ''}" onclick={() => activeTab = 'erp'}>
      <span class="material-symbols-outlined text-[18px]">sync_alt</span><span>ERP Sync</span>
    </button>
    <button class="tab-btn {activeTab === 'whatsapp' ? 'active' : ''} {!hasConfigAccess ? 'tab-disabled' : ''}"
      onclick={() => hasConfigAccess && (activeTab = 'whatsapp')}
      title={!hasConfigAccess ? 'Only Owners and Tenant Admins can access' : ''}>
      <span class="material-symbols-outlined text-[18px]">chat</span><span>WhatsApp Meta API</span>
      {#if !hasConfigAccess}<span class="material-symbols-outlined locked-badge text-[12px]">lock</span>{/if}
    </button>
    <button class="tab-btn {activeTab === 'gateways' ? 'active' : ''} {!hasConfigAccess ? 'tab-disabled' : ''}"
      onclick={() => hasConfigAccess && (activeTab = 'gateways')}
      title={!hasConfigAccess ? 'Only Owners and Tenant Admins can access' : ''}>
      <span class="material-symbols-outlined text-[18px]">payments</span><span>Payment Gateways</span>
      {#if !hasConfigAccess}<span class="material-symbols-outlined locked-badge text-[12px]">lock</span>{/if}
    </button>
  </div>

  <div class="tab-content-wrapper">

    <!-- ================================================================== -->
    <!-- ERP SYNC TAB -->
    <!-- ================================================================== -->
    {#if activeTab === 'erp'}
      {#if erpLoading}
        <div class="loading-state"><span class="material-symbols-outlined animate-spin text-[24px]">sync</span><span>Loading configuration...</span></div>
      {:else if erpError}
        <div class="error-state"><span class="material-symbols-outlined text-[20px]">error</span><span>{erpError}</span></div>
      {:else}
        <div class="settings-grid">
          <div class="config-panel">
            <form onsubmit={saveErpConfig}>
              <section class="vessel-card">
                <div class="card-header">
                  <span class="material-symbols-outlined text-secondary">settings_remote</span>
                  <h3>Connection Configuration</h3>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <span class="form-label">ERP Connector Type</span>
                    <select class="form-select" bind:value={connectorType}>
                      <option value="saint">Saint Enterprise</option>
                      <option value="profit">Profit Plus</option>
                      <option value="custom_sql">Custom SQL Connector</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <span class="form-label">Windows Connector API Key</span>
                    <div class="api-key-row">
                      <div class="password-wrapper">
                        <input type={showKey ? 'text' : 'password'} class="form-input" bind:value={apiKey} />
                        <button class="visibility-btn" onclick={() => showKey = !showKey} type="button">
                          <span class="material-symbols-outlined text-[18px]">{showKey ? 'visibility_off' : 'visibility'}</span>
                        </button>
                      </div>
                      <button type="button" class="btn btn-ghost btn-sm" onclick={generateApiKey} title="Regenerate API Key">
                        <span class="material-symbols-outlined text-[16px]">autorenew</span>
                      </button>
                    </div>
                    <span class="form-helper">Used as X-API-Key header by the Windows Connector daemon for POST /sync/delta</span>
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
                  <div class="test-connection-result" class:success={!testConnectionError} class:error={testConnectionError}>
                    <span>{testConnectionResult}</span>
                  </div>
                {/if}

                <div class="card-footer flex-between">
                  <button class="btn btn-ghost" onclick={testConnection} disabled={isTestingConnection} type="button">
                    {#if isTestingConnection}
                      <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Testing...
                    {:else}
                      Test Connection
                    {/if}
                  </button>
                  <button type="submit" class="btn btn-primary" disabled={erpSaving}>
                    {#if erpSaving}
                      <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Saving...
                    {:else}
                      <span class="material-symbols-outlined text-[16px]">save</span> Save Config
                    {/if}
                  </button>
                </div>
              </section>
            </form>

            <section class="vessel-card">
              <div class="card-header-flex">
                <div class="card-header">
                  <span class="material-symbols-outlined text-secondary">sync_alt</span>
                  <h3>Sync Rules</h3>
                </div>
                <div class="frequency-wrapper">
                  <label class="form-label" for="sync-frequency-select">Frequency:</label>
                  <select id="sync-frequency-select" class="form-select-sm" bind:value={syncFrequency}>
                    <option value={5}>Every 5 minutes</option>
                    <option value={15}>Every 15 minutes</option>
                    <option value={60}>Every 1 hour</option>
                    <option value={1440}>Daily at 12:00 AM</option>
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
                  <button class="toggle-switch {syncInventory ? 'on' : ''}" onclick={() => togglePipeline('syncInventory')} aria-label="Toggle inventory sync">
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
                  <button class="toggle-switch {syncPrices ? 'on' : ''}" onclick={() => togglePipeline('syncPrices')} aria-label="Toggle prices sync">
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
                  <button class="toggle-switch {syncCustomers ? 'on' : ''}" onclick={() => togglePipeline('syncCustomers')} aria-label="Toggle customers sync">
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
                  <button class="toggle-switch {syncSales ? 'on' : ''}" onclick={() => togglePipeline('syncSales')} aria-label="Toggle sales sync">
                    <span class="toggle-handle"></span>
                  </button>
                </div>
              </div>
            </section>
          </div>

          <div class="monitor-column">
            <section class="vessel-card health-banner">
              <h3 class="health-lbl">Sync Health Monitoring</h3>
              <div class="health-stats">
                <div class="health-row">
                  <span class="stat-lbl-light">Last Successful Sync</span>
                  <span class="stat-val-light font-data-mono">{erpHealth?.last_sync_at || 'Never'} <span class="lbl-small">{erpHealth?.uptime || ''}</span></span>
                </div>
                <div class="health-grid-2">
                  <div>
                    <span class="stat-lbl-light">Pending Deltas</span>
                    <span class="stat-val-light font-data-mono">{erpHealth?.pending_deltas ?? 0} <span class="lbl-small">records</span></span>
                  </div>
                  <div>
                    <span class="stat-lbl-light">Error Rate</span>
                    <span class="stat-val-light font-bold text-warning font-data-mono">{erpHealth ? (erpHealth.error_rate * 100).toFixed(2) + '%' : '0%'}</span>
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
                <button class="logs-view-all" onclick={loadErpLogs}>Refresh</button>
              </div>
              <div class="logs-list">
                {#if erpLogs.length === 0}
                  <div class="log-item"><p class="log-desc">No sync events yet.</p></div>
                {:else}
                  {#each erpLogs as log}
                    <div class="log-item">
                      <span class="log-dot" class:success={log.status === 'success'} class:error={log.status === 'error'}></span>
                      <div class="log-body">
                        <p class="log-title">{log.title || log.event_type || 'Event'}</p>
                        <p class="log-desc">{log.description || `${log.records_affected || 0} records affected`}</p>
                        <span class="log-time font-data-mono">{log.created_at || ''}</span>
                      </div>
                    </div>
                  {/each}
                {/if}
              </div>
              {#if erpLogsTotal > 10}
                <button class="logs-view-all" onclick={() => { erpLogsPage += 1; loadErpLogs(); }}>Load More ({erpLogsTotal - erpLogs.length} remaining)</button>
              {/if}
            </section>
          </div>
        </div>
      {/if}
    {/if}

    <!-- ================================================================== -->
    <!-- WHATSAPP CONFIG TAB -->
    <!-- ================================================================== -->
    {#if activeTab === 'whatsapp'}
      {#if !hasConfigAccess}
        <div class="error-state"><span class="material-symbols-outlined text-[20px]">lock</span><span>You do not have permission to configure WhatsApp. Only Owners and Tenant Admins can access this section.</span></div>
      {:else if waLoading}
        <div class="loading-state"><span class="material-symbols-outlined animate-spin text-[24px]">sync</span><span>Loading Meta configuration...</span></div>
      {:else}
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
              <label class="form-label" for="wa-waba-id">WABA ID (WhatsApp Business Account ID)</label>
              <input type="text" id="wa-waba-id" class="form-input" bind:value={waWabaId} placeholder="e.g. 123456789" required />
              <span class="form-helper">The WhatsApp Business Account ID from your Meta Business Manager.</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="wa-phone-id">Meta Phone Number ID</label>
              <input type="text" id="wa-phone-id" class="form-input" bind:value={waPhoneNumberId} placeholder="e.g. 109288194881023" required />
              <span class="form-helper">The unique identifier from your WhatsApp Business Manager dashboard.</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="wa-token">Meta Graph API System User Token (Permanent)</label>
              <div class="password-wrapper">
                <input type={showWaToken ? 'text' : 'password'} id="wa-token" class="form-input" bind:value={waGraphToken} placeholder={waHasExistingToken ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022 (already configured)' : 'e.g. EAAD...'} />
                <button class="visibility-btn" type="button" onclick={() => showWaToken = !showWaToken}>
                  <span class="material-symbols-outlined text-[18px]">{showWaToken ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
              <span class="form-helper">Permanent token from Business Manager System User. Leave blank to keep the existing value.</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="wa-verify">Webhook Verification Token</label>
              <input type="text" id="wa-verify" class="form-input font-data-mono" bind:value={waVerifyToken} placeholder="Custom verification token" required />
              <span class="form-helper">Pass this verification string when connecting Meta Webhook triggers to `{API_BASE}/webhooks/meta`.</span>
            </div>

            <div class="form-row">
              <div class="form-group">
                <span class="form-label">Enable WhatsApp Integration</span>
                <div class="toggle-wrapper">
                  <button type="button" class="toggle-switch {waIsActive ? 'on' : ''}" onclick={() => waIsActive = !waIsActive} aria-label="Toggle WhatsApp integration">
                    <span class="toggle-handle"></span>
                  </button>
                  <span class="toggle-label">{waIsActive ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
            </div>

            {#if waError}
              <div class="error-state-form"><span class="material-symbols-outlined text-[16px]">error</span><span>{waError}</span></div>
            {/if}

            <div class="card-footer">
              <button type="submit" class="btn btn-primary" disabled={isSavingWa}>
                {#if isSavingWa}
                  <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Saving Integration...
                {:else}
                  <span class="material-symbols-outlined text-[16px]">save</span> Save WhatsApp Config
                {/if}
              </button>
            </div>
          </form>
        </div>
      {/if}
    {/if}

    <!-- ================================================================== -->
    <!-- PAYMENT GATEWAYS TAB -->
    <!-- ================================================================== -->
    {#if activeTab === 'gateways'}
      {#if !hasConfigAccess}
        <div class="error-state"><span class="material-symbols-outlined text-[20px]">lock</span><span>You do not have permission to configure payment gateways. Only Owners and Tenant Admins can access this section.</span></div>
      {:else if gatewaysLoading}
        <div class="loading-state"><span class="material-symbols-outlined animate-spin text-[24px]">sync</span><span>Loading gateway configuration...</span></div>
      {:else}
        <div class="settings-grid settings-grid-gateways">
          <div class="gateway-selector-sidebar">
            <button class="gateway-nav-btn {selectedGateway === 'ramblay' ? 'active' : ''}" onclick={() => selectedGateway = 'ramblay'} type="button">
              <div class="gateway-nav-lbl">
                <span class="gateway-title">Ramblay C2P Gateway</span>
                <span class="gateway-desc-sub">Local PagoMovil Integration</span>
              </div>
              {#if ramActive}<span class="active-badge-dot"></span>{/if}
            </button>

            <button class="gateway-nav-btn {selectedGateway === 'binance' ? 'active' : ''}" onclick={() => selectedGateway = 'binance'} type="button">
              <div class="gateway-nav-lbl">
                <span class="gateway-title">Binance Pay</span>
                <span class="gateway-desc-sub">Crypto Payments Protocol</span>
              </div>
              {#if binActive}<span class="active-badge-dot"></span>{/if}
            </button>

            <button class="gateway-nav-btn {selectedGateway === 'pagoflash' ? 'active' : ''}" onclick={() => selectedGateway = 'pagoflash'} type="button">
              <div class="gateway-nav-lbl">
                <span class="gateway-title">PagoFlash</span>
                <span class="gateway-desc-sub">Credit & Debit Card Processing</span>
              </div>
              {#if pagoActive}<span class="active-badge-dot"></span>{/if}
            </button>
          </div>

          <div class="gateway-config-form">
            {#if selectedGateway === 'ramblay'}
              <form onsubmit={(e) => handleSaveGateway(e, 'ramblay')} class="vessel-card">
                <div class="card-header-flex">
                  <div class="card-header">
                    <span class="material-symbols-outlined text-secondary">payments</span>
                    <h3>Ramblay C2P Gateway Config</h3>
                  </div>
                  <button type="button" class="toggle-switch {ramActive ? 'on' : ''}" onclick={() => ramActive = !ramActive} aria-label="Toggle Ramblay gateway">
                    <span class="toggle-handle"></span>
                  </button>
                </div>
                <div class="form-group">
                  <label class="form-label" for="ram-url">Ramblay API Gateway URL</label>
                  <input type="url" id="ram-url" class="form-input" bind:value={ramApiUrl} required />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="ram-key">API Client Key</label>
                    <input type="text" id="ram-key" class="form-input font-data-mono" bind:value={ramApiKey} placeholder={ramHasExistingKey ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022 (already configured)' : 'Enter Ramblay API key'} />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="ram-secret">API Secret Token</label>
                    <div class="password-wrapper">
                      <input type={showRamSecret ? 'text' : 'password'} id="ram-secret" class="form-input font-data-mono" bind:value={ramApiSecret} placeholder={ramHasExistingSecret ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022 (already configured)' : 'Enter Ramblay API secret'} />
                      <button class="visibility-btn" type="button" onclick={() => showRamSecret = !showRamSecret}>
                        <span class="material-symbols-outlined text-[18px]">{showRamSecret ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div class="card-footer">
                  <button type="submit" class="btn btn-primary" disabled={ramSaving}>
                    {#if ramSaving}
                      <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Saving...
                    {:else}
                      <span class="material-symbols-outlined text-[16px]">save</span> Save Ramblay Config
                    {/if}
                  </button>
                </div>
              </form>
            {/if}

            {#if selectedGateway === 'binance'}
              <form onsubmit={(e) => handleSaveGateway(e, 'binance')} class="vessel-card">
                <div class="card-header-flex">
                  <div class="card-header">
                    <span class="material-symbols-outlined text-secondary">currency_bitcoin</span>
                    <h3>Binance Pay Gateway Config</h3>
                  </div>
                  <button type="button" class="toggle-switch {binActive ? 'on' : ''}" onclick={() => binActive = !binActive} aria-label="Toggle Binance gateway">
                    <span class="toggle-handle"></span>
                  </button>
                </div>
                <div class="form-group">
                  <label class="form-label" for="bin-url">Binance Pay Merchant API Endpoint</label>
                  <input type="url" id="bin-url" class="form-input" bind:value={binApiUrl} required />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="bin-key">Merchant API Key</label>
                    <input type="text" id="bin-key" class="form-input font-data-mono" bind:value={binApiKey} placeholder={binHasExistingKey ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022 (already configured)' : 'Enter Binance API key'} />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="bin-secret">Merchant Secret Key</label>
                    <div class="password-wrapper">
                      <input type={showBinSecret ? 'text' : 'password'} id="bin-secret" class="form-input font-data-mono" bind:value={binApiSecret} placeholder={binHasExistingSecret ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022 (already configured)' : 'Enter Binance secret key'} />
                      <button class="visibility-btn" type="button" onclick={() => showBinSecret = !showBinSecret}>
                        <span class="material-symbols-outlined text-[18px]">{showBinSecret ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div class="card-footer">
                  <button type="submit" class="btn btn-primary" disabled={binSaving}>
                    {#if binSaving}
                      <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Saving...
                    {:else}
                      <span class="material-symbols-outlined text-[16px]">save</span> Save Binance Config
                    {/if}
                  </button>
                </div>
              </form>
            {/if}

            {#if selectedGateway === 'pagoflash'}
              <form onsubmit={(e) => handleSaveGateway(e, 'pagoflash')} class="vessel-card">
                <div class="card-header-flex">
                  <div class="card-header">
                    <span class="material-symbols-outlined text-secondary">credit_card</span>
                    <h3>PagoFlash Gateway Config</h3>
                  </div>
                  <button type="button" class="toggle-switch {pagoActive ? 'on' : ''}" onclick={() => pagoActive = !pagoActive} aria-label="Toggle PagoFlash gateway">
                    <span class="toggle-handle"></span>
                  </button>
                </div>
                <div class="form-group">
                  <label class="form-label" for="pago-url">PagoFlash API Endpoint</label>
                  <input type="url" id="pago-url" class="form-input" bind:value={pagoApiUrl} required />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="pago-key">API Key</label>
                    <input type="text" id="pago-key" class="form-input font-data-mono" bind:value={pagoApiKey} placeholder={pagoHasExistingKey ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022 (already configured)' : 'Enter PagoFlash API key'} />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="pago-secret">API Secret</label>
                    <div class="password-wrapper">
                      <input type={showPagoSecret ? 'text' : 'password'} id="pago-secret" class="form-input font-data-mono" bind:value={pagoApiSecret} placeholder={pagoHasExistingSecret ? '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022 (already configured)' : 'Enter PagoFlash secret'} />
                      <button class="visibility-btn" type="button" onclick={() => showPagoSecret = !showPagoSecret}>
                        <span class="material-symbols-outlined text-[18px]">{showPagoSecret ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div class="card-footer">
                  <button type="submit" class="btn btn-primary" disabled={pagoSaving}>
                    {#if pagoSaving}
                      <span class="material-symbols-outlined animate-spin text-[16px]">sync</span> Saving...
                    {:else}
                      <span class="material-symbols-outlined text-[16px]">save</span> Save PagoFlash Config
                    {/if}
                  </button>
                </div>
              </form>
            {/if}
          </div>
        </div>
      {/if}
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

  .success-reconcile-alert,
  .error-alert-overlay {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    background-color: white;
    box-shadow: 0 10px 25px rgba(0,0,0,0.1);
    border-radius: var(--radius-lg);
    padding: 16px 24px;
    z-index: 100;
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .success-reconcile-alert { border-top: 4px solid var(--action-green); }
  .error-alert-overlay { border-top: 4px solid var(--status-error); }
  .animate-alert { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }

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
  .sync-badge.offline {
    background-color: var(--error-surface);
    border-color: rgba(239, 68, 68, 0.2);
  }
  .sync-badge-lbl {
    font-size: 12px;
    font-weight: 600;
    color: var(--action-green);
  }
  .sync-badge.offline .sync-badge-lbl {
    color: var(--status-error);
  }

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
  .tab-disabled { opacity: 0.5; cursor: not-allowed; }
  .locked-badge { color: var(--outline); margin-left: 4px; }
  .tab-content-wrapper { flex-grow: 1; display: flex; flex-direction: column; }

  .settings-single-col { max-width: 680px; width: 100%; }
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

  .settings-grid {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 20px;
  }
  .settings-grid-gateways {
    grid-template-columns: 1fr 2fr;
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
  .vessel-card:hover { border-color: var(--outline-variant); }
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
  .card-header .material-symbols-outlined { font-size: 20px; }

  .form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .api-key-row {
    display: flex;
    gap: 8px;
    align-items: stretch;
  }
  .api-key-row .password-wrapper {
    flex: 1;
  }
  .btn-sm {
    padding: 8px 12px;
    font-size: 12px;
    white-space: nowrap;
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
  .card-footer.flex-between {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .test-connection-result {
    padding: 10px 14px;
    border-radius: var(--radius-md);
    font-size: 12px;
  }
  .test-connection-result.success {
    background-color: var(--success-surface);
    color: var(--action-green);
    border: 1px solid rgba(16, 185, 129, 0.15);
  }
  .test-connection-result.error {
    background-color: var(--error-surface);
    color: var(--status-error);
    border: 1px solid rgba(239, 68, 68, 0.15);
  }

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
  .frequency-wrapper .form-label { margin-bottom: 0; }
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
  .toggle-switch.on { background-color: var(--secondary); }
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
  .toggle-switch.on .toggle-handle { transform: translateX(20px); }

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
  .health-banner:hover { border-color: transparent; }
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
  .btn-manual-sync:hover { background-color: var(--secondary-hover); }

  .animate-spin { animation: spin 1.2s linear infinite; }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .logs-card { gap: 16px; }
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
  .gateway-nav-btn:hover { border-color: var(--outline-variant); }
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

  .loading-state {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 60px 20px;
    color: var(--on-surface-variant);
    font-size: 14px;
  }
  .error-state {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 40px 20px;
    color: var(--status-error);
    font-size: 13px;
  }
  .error-state-form {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 14px;
    border-radius: var(--radius-md);
    background-color: var(--error-surface);
    color: var(--status-error);
    border: 1px solid rgba(239, 68, 68, 0.15);
    font-size: 12px;
  }

  .toggle-wrapper {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 0;
  }
  .toggle-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--on-surface);
  }
</style>
