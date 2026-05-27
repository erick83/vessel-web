<script lang="ts">
  import { onMount } from 'svelte';
  import Sidebar from './lib/Sidebar.svelte';
  import InboxView from './lib/InboxView.svelte';
  import CatalogView from './lib/CatalogView.svelte';
  import AnalyticsView from './lib/AnalyticsView.svelte';
  import SettingsView from './lib/SettingsView.svelte';
  import OrdersView from './lib/OrdersView.svelte';
  import LoginView from './lib/LoginView.svelte';
  import AdminView from './lib/AdminView.svelte';
  import type { User, AuthData } from './models/user';

  // Auth & View state
  let currentUser = $state<User | null>(null);
  let currentView = $state<string>('login');
  let topSearch = $state<string>('');
  let showProfileDropdown = $state<boolean>(false);

  // WebSocket global state
  let wsConnected = $state<boolean>(false);
  let ws: WebSocket | null = null;
  let reconnectTimeout: any = null;

  /**
   * Connect to WebSocket globally
   */
  function connectWebSocket(token: string) {
    if (ws) {
      try { ws.close(); } catch (e) {}
    }

    const wsUrl = `${import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws'}?token=${token}`;
    console.log('Connecting global WebSocket to:', wsUrl);
    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('Global WebSocket connected successfully');
      wsConnected = true;
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = null;
      }
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        // Dispatch global event on window for views to consume
        const wsEvent = new CustomEvent('vessel-ws', { detail: data });
        window.dispatchEvent(wsEvent);
      } catch (e) {
        console.error('Failed to parse incoming WebSocket message:', e);
      }
    };

    ws.onerror = (err) => {
      console.warn('Global WebSocket connection error:', err);
      wsConnected = false;
    };

    ws.onclose = () => {
      console.log('Global WebSocket closed');
      wsConnected = false;
      // Auto-reconnect after 5 seconds if user remains logged in
      if (currentUser) {
        if (reconnectTimeout) clearTimeout(reconnectTimeout);
        reconnectTimeout = setTimeout(() => {
          console.log('Attempting global WebSocket reconnection...');
          const auth = localStorage.getItem('vessel_auth');
          if (auth) {
            try {
              const data = JSON.parse(auth) as AuthData;
              connectWebSocket(data.token);
            } catch (e) {}
          }
        }, 5000);
      }
    };
  }

  // Manage connection lifecycle reactively
  $effect(() => {
    if (currentUser) {
      const auth = localStorage.getItem('vessel_auth');
      if (auth) {
        try {
          const data = JSON.parse(auth) as AuthData;
          connectWebSocket(data.token);
        } catch (e) {}
      }
    }

    return () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (ws) {
        ws.close();
        ws = null;
      }
      wsConnected = false;
    };
  });

  // System Admin Tenant context selector
  const systemTenants: Array<{ id: string; name: string }> = [
    { id: '550e8400-e29b-41d4-a716-446655440000', name: 'AutoParts C.A. (Demo Tenant)' },
    { id: '550e8400-e29b-41d4-a716-446655440001', name: 'Ferreteria Central' },
    { id: '550e8400-e29b-41d4-a716-446655440002', name: 'Inversiones Tulipán' }
  ];
  let activeTenantId = $state<string>('550e8400-e29b-41d4-a716-446655440000');

  // Handle updates to routing hash from currentView
  $effect(() => {
    if (currentView && currentUser) {
      window.location.hash = `#/${currentView}`;
    }
  });

  // Guard routing logic
  function updateViewFromHash() {
    const hash = window.location.hash || '#/inbox';
    const view = hash.replace('#/', '');

    // Check localStorage in case currentUser is null but auth exists
    if (!currentUser) {
      const auth = localStorage.getItem('vessel_auth');
      if (auth) {
        try {
          const data = JSON.parse(auth) as AuthData;
          currentUser = data.user;
        } catch (e) {
          localStorage.removeItem('vessel_auth');
        }
      }
    }

    if (view === 'login') {
      if (currentUser) {
        // Already logged in, go to home view
        const homeView = currentUser.role === 'platform_operator' ? 'admin' : 'inbox';
        window.location.hash = `#/${homeView}`;
        currentView = homeView;
      } else {
        currentView = 'login';
      }
      return;
    }

    if (!currentUser) {
      window.location.hash = '#/login';
      currentView = 'login';
      return;
    }

    // Role-based guards
    const role = currentUser.role;
    if (view === 'admin') {
      if (role !== 'system_admin' && role !== 'platform_operator') {
        // Restricted access
        window.location.hash = '#/inbox';
        currentView = 'inbox';
      } else {
        currentView = 'admin';
      }
    } else if (['inbox', 'catalog', 'analytics', 'orders', 'settings'].includes(view)) {
      if (role === 'platform_operator') {
        // Platform operators cannot view business data
        window.location.hash = '#/admin';
        currentView = 'admin';
      } else {
        currentView = view;
      }
    } else {
      // Fallback
      const homeView = role === 'platform_operator' ? 'admin' : 'inbox';
      window.location.hash = `#/${homeView}`;
      currentView = homeView;
    }
  }

  /**
   * Handles user login completion.
   */
  function handleLogin(authData: AuthData) {
    currentUser = authData.user;
    const homeView = currentUser.role === 'platform_operator' ? 'admin' : 'inbox';
    window.location.hash = `#/${homeView}`;
    currentView = homeView;
  }

  /**
   * Handles signing out the user.
   */
  function handleSignOut() {
    localStorage.removeItem('vessel_auth');
    currentUser = null;
    showProfileDropdown = false;
    window.location.hash = '#/login';
    currentView = 'login';
  }

  onMount(() => {
    updateViewFromHash();

    const handleHashChange = () => {
      updateViewFromHash();
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  });
</script>

{#if currentView === 'login'}
  <LoginView onLogin={handleLogin} />
{:else}
  <div class="app-layout">
    <!-- Sidebar Navigation -->
    <Sidebar bind:currentView={currentView} currentUser={currentUser} onSignOut={handleSignOut} />

    <!-- Main Shell -->
    <main class="main-shell">
      <!-- Top App Bar Header -->
      <header class="top-bar">
        <div class="flex-align-center gap-4">
          <div class="search-container">
            <span class="material-symbols-outlined search-icon">search</span>
            <input 
              type="text" 
              placeholder="Search customer, SKU or orders..." 
              class="search-input" 
              bind:value={topSearch} 
            />
          </div>

          <!-- System Admin tenant context selector -->
          {#if currentUser && currentUser.role === 'system_admin'}
            <div class="tenant-context-container">
              <span class="material-symbols-outlined text-[16px] text-secondary">corporate_fare</span>
              <span class="tenant-ctx-label font-bold text-[12px]">Tenant Context:</span>
              <select bind:value={activeTenantId} class="tenant-ctx-select">
                {#each systemTenants as t}
                  <option value={t.id}>{t.name}</option>
                {/each}
              </select>
            </div>
          {/if}

          <!-- Normal Tenant display info -->
          {#if currentUser && currentUser.role !== 'system_admin' && currentUser.role !== 'platform_operator'}
            <div class="tenant-badge font-bold">
              <span class="material-symbols-outlined text-[14px]">domain</span>
              <span>Demo Tenant</span>
            </div>
          {/if}

          {#if wsConnected}
            <div class="badge-connected">
              <span class="pulse-dot"></span>
              <span>Websocket Connected</span>
            </div>
          {:else}
            <div class="badge-connected disconnected">
              <span class="pulse-dot red-dot"></span>
              <span>Websocket Offline</span>
            </div>
          {/if}
        </div>

        <div class="flex-align-center gap-6">
          <button class="icon-notif-btn" aria-label="Notifications">
            <span class="material-symbols-outlined">notifications</span>
            <span class="notif-badge"></span>
          </button>
          
          {#if currentUser && currentUser.role !== 'platform_operator'}
            <button class="btn btn-primary btn-header-create" onclick={() => window.location.hash = '#/orders'}>
              <span class="material-symbols-outlined text-[16px]">add_shopping_cart</span>
              Create Order
            </button>
          {/if}
          
          <div class="h-divider"></div>

          <!-- User Profile button and dropdown menu -->
          <div class="profile-dropdown-wrapper">
            <button class="user-profile-btn" onclick={() => showProfileDropdown = !showProfileDropdown}>
              {#if currentUser}
                <div class="avatar-fallback">
                  {currentUser.full_name ? currentUser.full_name[0].toUpperCase() : 'U'}
                </div>
              {:else}
                <img 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuA_nP4w_-6rLhOCn-laB06wufxDtzIesyvK7wbYd9XBleFfCiicq8Ra4ZzK8rDSf4Dd_2aNtwaS41nBeaG3M66CQLpibo8PyZFsnUJNrfQIQEc9Oos2lxbCncKAD_wNR2p9BQNzUW3vbwHx9Sidxw52D3Ge2cSE5F022QzY8ydyCZwRXcxmJEWai5VVLRMAJ2Nle5lGGZCL7iN32R6vvvWf-0rVEkWxixwZmf17Wyw-qnD02ikfGVLGN7Zk4TJYS7pldviyr23d7ko" 
                  alt="Profile Avatar" 
                  class="avatar" 
                />
              {/if}
            </button>

            {#if showProfileDropdown && currentUser}
              <div class="profile-menu-dropdown">
                <div class="dropdown-header">
                  <p class="dropdown-name font-bold">{currentUser.full_name}</p>
                  <p class="dropdown-email">{currentUser.email}</p>
                  <p class="dropdown-role-badge">{currentUser.role.replace('_', ' ')}</p>
                </div>
                <div class="dropdown-divider"></div>
                <button class="dropdown-item" onclick={handleSignOut}>
                  <span class="material-symbols-outlined text-[18px]">logout</span>
                  <span>Sign Out</span>
                </button>
              </div>
            {/if}
          </div>
        </div>
      </header>

      <!-- Active View Router -->
      {#if currentView === 'inbox'}
        <InboxView currentUser={currentUser} activeTenantId={activeTenantId} />
      {:else if currentView === 'catalog'}
        <CatalogView currentUser={currentUser} activeTenantId={activeTenantId} />
      {:else if currentView === 'analytics'}
        <AnalyticsView currentUser={currentUser} activeTenantId={activeTenantId} />
      {:else if currentView === 'orders'}
        <OrdersView currentUser={currentUser} activeTenantId={activeTenantId} />
      {:else if currentView === 'settings'}
        <SettingsView currentUser={currentUser} />
      {:else if currentView === 'admin'}
        <AdminView />
      {/if}
    </main>
  </div>
{/if}

<style>
  .flex-align-center {
    display: flex;
    align-items: center;
  }
  .gap-4 {
    gap: 16px;
  }
  .gap-6 {
    gap: 24px;
  }
  .h-divider {
    width: 1px;
    height: 24px;
    background-color: var(--border-subtle);
  }
  
  .icon-notif-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--on-surface-variant);
    position: relative;
    padding: 6px;
    border-radius: var(--radius-full);
    display: flex;
    transition: background-color 0.2s;
  }
  .icon-notif-btn:hover {
    background-color: var(--surface-container);
    color: var(--on-surface);
  }
  .notif-badge {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 8px;
    height: 8px;
    background-color: var(--status-error);
    border-radius: var(--radius-full);
    border: 2px solid white;
  }

  .btn-header-create {
    padding: 8px 16px;
    font-size: 12px;
  }

  /* Tenant Selector for System Admins */
  .tenant-context-container {
    display: flex;
    align-items: center;
    gap: 8px;
    background-color: var(--surface-container-low);
    border: 1px solid var(--border-subtle);
    padding: 6px 12px;
    border-radius: var(--radius-md);
  }
  .tenant-ctx-label {
    font-size: 11px;
    color: var(--vessel-navy);
    text-transform: uppercase;
  }
  .tenant-ctx-select {
    border: none;
    background: none;
    font-size: 12px;
    font-weight: 700;
    color: var(--secondary);
    outline: none;
    cursor: pointer;
  }

  /* Normal Tenant Badge */
  .tenant-badge {
    display: flex;
    align-items: center;
    gap: 6px;
    background-color: #f1f5f9;
    color: #475569;
    padding: 6px 12px;
    border-radius: var(--radius-md);
    font-size: 12px;
    border: 1px solid var(--border-subtle);
  }

  /* Profile Avatar and Dropdown */
  .profile-dropdown-wrapper {
    position: relative;
    display: flex;
  }
  
  .user-profile-btn {
    display: flex;
    align-items: center;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
  }

  .avatar-fallback {
    width: 36px;
    height: 36px;
    border-radius: 99px;
    background-color: var(--primary-container);
    color: white;
    font-size: 14px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    border: 2px solid white;
  }

  .profile-menu-dropdown {
    position: absolute;
    top: 44px;
    right: 0;
    width: 220px;
    background-color: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
    padding: 12px;
    display: flex;
    flex-direction: column;
    z-index: 100;
    animation: dropdownFade 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }

  @keyframes dropdownFade {
    from { transform: translateY(-5px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }

  .dropdown-header {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 4px 8px 8px;
  }

  .dropdown-name {
    font-size: 13px;
    color: var(--vessel-navy);
  }

  .dropdown-email {
    font-size: 11px;
    color: var(--on-surface-variant);
    word-break: break-all;
  }

  .dropdown-role-badge {
    align-self: flex-start;
    font-size: 9px;
    font-weight: 700;
    background-color: rgba(0, 81, 213, 0.08);
    color: var(--secondary);
    padding: 2px 6px;
    border-radius: var(--radius-sm);
    text-transform: uppercase;
    margin-top: 6px;
  }

  .dropdown-divider {
    height: 1px;
    background-color: var(--border-subtle);
    margin: 8px 0;
  }

  .dropdown-item {
    background: none;
    border: none;
    cursor: pointer;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: var(--radius-md);
    color: var(--on-surface);
    font-size: 12px;
    font-weight: 600;
    transition: background-color 0.2s;
    text-align: left;
  }

  .dropdown-item:hover {
    background-color: var(--vessel-light);
    color: var(--status-error);
  }
</style>
