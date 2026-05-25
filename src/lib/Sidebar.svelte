<script>
  /**
   * @typedef {Object} SidebarProps
   * @property {string} currentView
   * @property {import('../types').User | null} currentUser
   * @property {(() => void) | null} onSignOut
   */

  /** @type {SidebarProps} */
  let { currentView = $bindable(), currentUser = null, onSignOut = null } = $props();

  // Compute allowed menu items reactive to currentUser changes
  /** @type {Array<{ id: string, label: string, icon: string }>} */
  const allowedMenuItems = $derived(
    (() => {
      if (!currentUser) return [];
      const role = currentUser.role;
      /** @type {Array<{ id: string, label: string, icon: string }>} */
      const items = [];
      
      // Platform operations views
      if (role === 'system_admin' || role === 'platform_operator') {
        items.push({ id: 'admin', label: 'Admin Portal', icon: 'shield_person' });
      }
      
      // Business operations views
      if (role !== 'platform_operator') {
        items.push(
          { id: 'inbox', label: 'Inbox', icon: 'chat' },
          { id: 'catalog', label: 'Catalog', icon: 'inventory_2' },
          { id: 'analytics', label: 'Analytics', icon: 'bar_chart' },
          { id: 'orders', label: 'Orders', icon: 'receipt_long' },
          { id: 'settings', label: 'Settings', icon: 'settings' }
        );
      }
      
      return items;
    })()
  );
</script>

<aside class="sidebar">
  <div class="sidebar-header">
    <h1 class="sidebar-title">Vessel CRM</h1>
    <p class="sidebar-subtitle">Enterprise Retail</p>
  </div>
  
  <nav class="sidebar-nav">
    {#each allowedMenuItems as item}
      <button 
        class="sidebar-link {currentView === item.id ? 'active' : ''}" 
        onclick={() => currentView = item.id}
      >
        <span class="material-symbols-outlined">{item.icon}</span>
        <span>{item.label}</span>
      </button>
    {/each}
  </nav>
  
  <div class="sidebar-footer">
    {#if currentUser}
      <div class="profile-info-block">
        <div class="profile-avatar-fallback">
          {currentUser.full_name ? currentUser.full_name[0].toUpperCase() : 'U'}
        </div>
        <div class="profile-text">
          <p class="profile-name">{currentUser.full_name}</p>
          <p class="profile-role">{currentUser.role.replace('_', ' ')}</p>
        </div>
      </div>
    {/if}
    
    <button class="sidebar-link" onclick={onSignOut}>
      <span class="material-symbols-outlined">logout</span>
      <span>Sign Out</span>
    </button>
  </div>
</aside>

<style>
  button {
    background: none;
    border: none;
    cursor: pointer;
    text-align: left;
    width: 100%;
  }

  .profile-info-block {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px;
    margin-bottom: 12px;
    background-color: var(--surface-container-low);
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
  }

  .profile-avatar-fallback {
    width: 32px;
    height: 32px;
    border-radius: 99px;
    background-color: var(--primary-container);
    color: white;
    font-size: 13px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .profile-text {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .profile-name {
    font-size: 12px;
    font-weight: 700;
    color: var(--vessel-navy);
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
  }

  .profile-role {
    font-size: 10px;
    color: var(--on-surface-variant);
    text-transform: uppercase;
    font-weight: 600;
    margin-top: 1px;
  }
</style>
