<script>
  /** @type {import('../types').Tenant[]} */
  let tenants = $state([
    { id: '1', name: 'AutoParts C.A.', slug: 'autoparts', status: 'active', plan: 'Enterprise', created_at: '2026-02-15' },
    { id: '2', name: 'Ferreteria Central', slug: 'ferrecentra', status: 'active', plan: 'Growth', created_at: '2026-03-01' },
    { id: '3', name: 'Inversiones Tulipán', slug: 'tulipan', status: 'active', plan: 'Starter', created_at: '2026-04-10' },
    { id: '4', name: 'Droguería FarmaRed', slug: 'farmared', status: 'suspended', plan: 'Growth', created_at: '2026-01-20' },
    { id: '5', name: 'Textiles El Globo', slug: 'elglobo', status: 'provisioning', plan: 'Starter', created_at: '2026-05-24' }
  ]);

  /** @type {import('../types').AdminLog[]} */
  let adminLogs = $state([
    { time: '18:42:01', event: 'Tenant "Textiles El Globo" registration initiated', type: 'system' },
    { time: '18:35:10', event: 'Payment Gateway config updated for "Ferreteria Central"', type: 'action' },
    { time: '18:22:45', event: 'Daily database replication task completed successfully', type: 'success' },
    { time: '17:01:12', event: 'Tenant "Droguería FarmaRed" suspended (unpaid invoice)', type: 'warning' }
  ]);

  /** @type {boolean} */
  let showCreateModal = $state(false);
  /** @type {string} */
  let newTenantName = $state('');
  /** @type {string} */
  let newTenantSlug = $state('');
  /** @type {'Starter' | 'Growth' | 'Enterprise'} */
  let newTenantPlan = $state('Growth');
  /** @type {boolean} */
  let isCreating = $state(false);

  /**
   * Opens the Create Tenant modal and resets its values.
   */
  function openCreateModal() {
    newTenantName = '';
    newTenantSlug = '';
    newTenantPlan = 'Growth';
    showCreateModal = true;
  }

  /**
   * Handle Create Tenant Submission
   * @param {SubmitEvent} e
   */
  function handleCreateTenant(e) {
    e.preventDefault();
    if (!newTenantName || !newTenantSlug) return;

    isCreating = true;
    
    // Simulate tenant provisioning endpoint POST /api/v1/admin/tenants
    setTimeout(() => {
      /** @type {import('../types').Tenant} */
      const newTenant = {
        id: (tenants.length + 1).toString(),
        name: newTenantName,
        slug: newTenantSlug.toLowerCase().replace(/[^a-z0-9]/g, ''),
        status: 'active',
        plan: newTenantPlan,
        created_at: new Date().toISOString().split('T')[0]
      };

      tenants = [...tenants, newTenant];
      
      // Add log
      adminLogs = [
        { time: new Date().toTimeString().split(' ')[0], event: `Tenant "${newTenant.name}" provisioned successfully`, type: 'success' },
        ...adminLogs
      ];

      isCreating = false;
      showCreateModal = false;
    }, 1500);
  }

  /**
   * Toggle tenant active/suspended status
   * @param {string} id
   */
  function toggleTenantStatus(id) {
    tenants = tenants.map(t => {
      if (t.id === id) {
        /** @type {'active' | 'suspended'} */
        const nextStatus = t.status === 'active' ? 'suspended' : 'active';
        // Add log
        adminLogs = [
          { 
            time: new Date().toTimeString().split(' ')[0], 
            event: `Tenant "${t.name}" status changed to ${nextStatus}`, 
            type: nextStatus === 'active' ? 'success' : 'warning' 
          },
          ...adminLogs
        ];
        return { ...t, status: nextStatus };
      }
      return t;
    });
  }

  /**
   * Delete / Deprovision tenant
   * @param {string} id
   */
  function deleteTenant(id) {
    const tenant = tenants.find(t => t.id === id);
    if (!tenant) return;
    if (confirm(`Are you sure you want to completely deprovision and delete tenant "${tenant.name}"?`)) {
      tenants = tenants.filter(t => t.id !== id);
      adminLogs = [
        { time: new Date().toTimeString().split(' ')[0], event: `Tenant "${tenant.name}" deleted and clean-up triggered`, type: 'error' },
        ...adminLogs
      ];
    }
  }
</script>

<div class="admin-view custom-scrollbar">
  <!-- Top Header bar -->
  <header class="admin-header">
    <div>
      <h2 class="view-title">Platform Operations Dashboard</h2>
      <p class="view-subtitle">Monitor system status, platform performance, and manage active tenants.</p>
    </div>

    <button class="btn btn-navy" onclick={openCreateModal}>
      <span class="material-symbols-outlined text-[16px]">add</span>
      <span>Register Tenant</span>
    </button>
  </header>

  <!-- Metrics Grid -->
  <div class="metrics-grid">
    <div class="metric-card">
      <div class="metric-info">
        <span class="metric-label">Total Tenants</span>
        <span class="metric-value font-data-mono">{tenants.length}</span>
      </div>
      <div class="metric-icon-wrapper secondary">
        <span class="material-symbols-outlined">corporate_fare</span>
      </div>
    </div>

    <div class="metric-card">
      <div class="metric-info">
        <span class="metric-label">API Health</span>
        <span class="metric-value text-green font-data-mono">99.98%</span>
      </div>
      <div class="metric-icon-wrapper success">
        <span class="material-symbols-outlined">network_check</span>
      </div>
    </div>

    <div class="metric-card">
      <div class="metric-info">
        <span class="metric-label">Global API Traffic</span>
        <span class="metric-value font-data-mono">1,452 <span class="lbl-small">req/m</span></span>
      </div>
      <div class="metric-icon-wrapper info">
        <span class="material-symbols-outlined">bar_chart</span>
      </div>
    </div>

    <div class="metric-card">
      <div class="metric-info">
        <span class="metric-label">Platform Storage</span>
        <span class="metric-value font-data-mono">24.6 <span class="lbl-small">GB</span></span>
      </div>
      <div class="metric-icon-wrapper warning">
        <span class="material-symbols-outlined">database</span>
      </div>
    </div>
  </div>

  <div class="admin-body-layout">
    <!-- Tenants Management Section -->
    <div class="tenants-card">
      <div class="card-title-bar">
        <h3>Registered Tenants</h3>
        <span class="badge-count font-data-mono">{tenants.length} total</span>
      </div>

      <div class="table-wrapper">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Tenant Name</th>
              <th>Subdomain Slug</th>
              <th>Subscription</th>
              <th>Status</th>
              <th>Registered At</th>
              <th class="actions-header">Actions</th>
            </tr>
          </thead>
          <tbody>
            {#each tenants as tenant}
              <tr>
                <td>
                  <div class="tenant-name-cell">
                    <span class="material-symbols-outlined tenant-avatar">domain</span>
                    <span>{tenant.name}</span>
                  </div>
                </td>
                <td>
                  <span class="slug-tag font-data-mono">{tenant.slug}.vesselcrm.com</span>
                </td>
                <td>
                  <span class="plan-tag plan-{tenant.plan.toLowerCase()}">{tenant.plan}</span>
                </td>
                <td>
                  <span class="status-indicator status-{tenant.status}">
                    {tenant.status}
                  </span>
                </td>
                <td class="font-data-mono">{tenant.created_at}</td>
                <td>
                  <div class="actions-cell">
                    <button 
                      class="action-icon-btn {tenant.status === 'active' ? 'suspend' : 'activate'}" 
                      onclick={() => toggleTenantStatus(tenant.id)}
                      title={tenant.status === 'active' ? 'Suspend Tenant' : 'Activate Tenant'}
                    >
                      <span class="material-symbols-outlined text-[18px]">
                        {tenant.status === 'active' ? 'block' : 'check_circle'}
                      </span>
                    </button>
                    <button 
                      class="action-icon-btn delete" 
                      onclick={() => deleteTenant(tenant.id)}
                      title="Deprovision Tenant"
                    >
                      <span class="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Live Event Feed -->
    <div class="logs-sidebar-card">
      <div class="card-title-bar">
        <h3>Platform Audit Logs</h3>
      </div>
      <div class="log-items-container">
        {#each adminLogs as log}
          <div class="admin-log-item log-type-{log.type}">
            <div class="log-header-row">
              <span class="log-time font-data-mono">{log.time}</span>
              <span class="log-indicator-dot"></span>
            </div>
            <p class="log-text">{log.event}</p>
          </div>
        {/each}
      </div>
    </div>
  </div>

  <!-- Create Tenant Modal -->
  {#if showCreateModal}
    <div class="modal-overlay">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Register & Provision Tenant</h3>
          <button class="close-btn" onclick={() => showCreateModal = false} disabled={isCreating}>
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onsubmit={handleCreateTenant} class="modal-form">
          <div class="form-group">
            <label class="form-label" for="tenant-name">Tenant Business Name</label>
            <input 
              type="text" 
              id="tenant-name"
              class="form-input" 
              bind:value={newTenantName} 
              placeholder="e.g. Distribuidora Polar C.A." 
              required
              disabled={isCreating}
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="tenant-slug">Subdomain Slug</label>
            <div class="slug-input-wrapper">
              <input 
                type="text" 
                id="tenant-slug"
                class="form-input" 
                bind:value={newTenantSlug} 
                placeholder="e.g. polar" 
                required
                disabled={isCreating}
              />
              <span class="slug-suffix font-data-mono">.vesselcrm.com</span>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="tenant-plan">Billing Plan Tier</label>
            <select id="tenant-plan" class="form-select" bind:value={newTenantPlan} disabled={isCreating}>
              <option value="Starter">Starter (up to 3 agents)</option>
              <option value="Growth">Growth (up to 10 agents)</option>
              <option value="Enterprise">Enterprise (unlimited agents + dedicated sync)</option>
            </select>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" onclick={() => showCreateModal = false} disabled={isCreating}>Cancel</button>
            <button type="submit" class="btn btn-primary" disabled={isCreating}>
              {#if isCreating}
                <span class="material-symbols-outlined animate-spin text-[16px]">sync</span>
                <span>Provisioning...</span>
              {:else}
                <span>Create & Provision</span>
              {/if}
            </button>
          </div>
        </form>
      </div>
    </div>
  {/if}
</div>

<style>
  .admin-view {
    padding: var(--margin-desktop);
    overflow-y: auto;
    height: 100%;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    gap: 24px;
    background-color: var(--vessel-light);
  }

  .admin-header {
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

  /* Metrics Styling */
  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }

  .metric-card {
    background: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    transition: all 0.2s;
  }

  .metric-card:hover {
    border-color: var(--outline-variant);
  }

  .metric-info {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .metric-label {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    color: var(--on-surface-variant);
    letter-spacing: 0.05em;
  }

  .metric-value {
    font-size: 22px;
    font-weight: 700;
    color: var(--vessel-navy);
  }

  .metric-value .lbl-small {
    font-size: 12px;
    font-weight: 500;
    color: var(--on-surface-variant);
  }

  .metric-icon-wrapper {
    width: 44px;
    height: 44px;
    border-radius: var(--radius-lg);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .metric-icon-wrapper.secondary {
    background-color: rgba(0, 81, 213, 0.08);
    color: var(--secondary);
  }

  .metric-icon-wrapper.success {
    background-color: var(--success-surface);
    color: var(--action-green);
  }

  .metric-icon-wrapper.info {
    background-color: #eff6ff;
    color: #3b82f6;
  }

  .metric-icon-wrapper.warning {
    background-color: #fffbeb;
    color: var(--status-warning);
  }

  .text-green {
    color: var(--action-green);
  }

  /* Layout */
  .admin-body-layout {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 20px;
  }

  .tenants-card {
    background: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .card-title-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--border-subtle);
    padding-bottom: 14px;
  }

  .card-title-bar h3 {
    font-size: 15px;
    font-weight: 700;
    color: var(--vessel-navy);
  }

  .badge-count {
    background-color: var(--vessel-light);
    border: 1px solid var(--border-subtle);
    padding: 4px 8px;
    border-radius: var(--radius-md);
    font-size: 11px;
    font-weight: 600;
    color: var(--on-surface-variant);
  }

  .table-wrapper {
    overflow-x: auto;
  }

  .admin-table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }

  .admin-table th {
    padding: 12px 16px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    color: var(--on-surface-variant);
    border-bottom: 2px solid var(--border-subtle);
  }

  .admin-table td {
    padding: 14px 16px;
    font-size: 13px;
    color: var(--on-surface);
    border-bottom: 1px solid var(--border-subtle);
  }

  .tenant-name-cell {
    display: flex;
    align-items: center;
    gap: 12px;
    font-weight: 600;
  }

  .tenant-avatar {
    color: var(--outline);
    font-size: 20px;
  }

  .slug-tag {
    background-color: var(--vessel-light);
    padding: 4px 8px;
    border-radius: var(--radius-sm);
    font-size: 12px;
    color: var(--outline);
    border: 1px solid var(--border-subtle);
  }

  .plan-tag {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: var(--radius-sm);
    text-transform: uppercase;
  }

  .plan-starter { background-color: #f3f4f6; color: #4b5563; }
  .plan-growth { background-color: #eff6ff; color: #1d4ed8; }
  .plan-enterprise { background-color: #faf5ff; color: #6b21a8; }

  .status-indicator {
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: var(--radius-full);
    text-transform: uppercase;
    display: inline-block;
  }

  .status-active { background-color: var(--success-surface); color: var(--action-green); }
  .status-suspended { background-color: var(--error-bg); color: var(--status-error); }
  .status-provisioning { background-color: #fffbeb; color: var(--status-warning); }

  .actions-header {
    text-align: right;
  }

  .actions-cell {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .action-icon-btn {
    width: 32px;
    height: 32px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background-color: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--on-surface-variant);
    transition: all 0.2s;
  }

  .action-icon-btn:hover {
    border-color: var(--outline-variant);
  }

  .action-icon-btn.suspend:hover {
    background-color: var(--error-bg);
    color: var(--status-error);
    border-color: var(--status-error);
  }

  .action-icon-btn.activate:hover {
    background-color: var(--success-surface);
    color: var(--action-green);
    border-color: var(--action-green);
  }

  .action-icon-btn.delete:hover {
    background-color: var(--error-bg);
    color: var(--status-error);
    border-color: var(--status-error);
  }

  /* Audit Logs Card */
  .logs-sidebar-card {
    background: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    height: fit-content;
  }

  .log-items-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 400px;
    overflow-y: auto;
    padding-right: 4px;
  }

  .admin-log-item {
    border-left: 3px solid var(--border-subtle);
    padding-left: 12px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .log-header-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .log-time {
    font-size: 11px;
    color: var(--outline);
  }

  .log-indicator-dot {
    width: 6px;
    height: 6px;
    border-radius: 99px;
    background-color: var(--border-subtle);
  }

  .log-text {
    font-size: 12px;
    color: var(--on-surface);
    line-height: 1.4;
  }

  .admin-log-item.log-type-success {
    border-left-color: var(--action-green);
  }
  .admin-log-item.log-type-success .log-indicator-dot {
    background-color: var(--action-green);
  }

  .admin-log-item.log-type-warning {
    border-left-color: var(--status-warning);
  }
  .admin-log-item.log-type-warning .log-indicator-dot {
    background-color: var(--status-warning);
  }

  .admin-log-item.log-type-error {
    border-left-color: var(--status-error);
  }
  .admin-log-item.log-type-error .log-indicator-dot {
    background-color: var(--status-error);
  }

  .admin-log-item.log-type-system {
    border-left-color: var(--secondary);
  }
  .admin-log-item.log-type-system .log-indicator-dot {
    background-color: var(--secondary);
  }

  /* Modal Styling */
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--border-subtle);
    padding: 20px 24px;
  }

  .modal-header h3 {
    font-size: 16px;
    font-weight: 700;
    color: var(--vessel-navy);
  }

  .close-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--on-surface-variant);
    display: flex;
  }

  .close-btn:hover {
    color: var(--on-surface);
  }

  .modal-form {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .slug-input-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .slug-suffix {
    font-size: 13px;
    color: var(--on-surface-variant);
    font-weight: 600;
  }

  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    border-top: 1px solid var(--border-subtle);
    padding-top: 20px;
    margin-top: 8px;
  }

  .animate-spin {
    animation: spin 1.2s linear infinite;
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
</style>
