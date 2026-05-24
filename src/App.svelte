<script>
  import Sidebar from './lib/Sidebar.svelte';
  import InboxView from './lib/InboxView.svelte';
  import CatalogView from './lib/CatalogView.svelte';
  import AnalyticsView from './lib/AnalyticsView.svelte';
  import SettingsView from './lib/SettingsView.svelte';
  import OrdersView from './lib/OrdersView.svelte';

  // Svelte 5 Runes for view state
  let currentView = $state('inbox');
  let topSearch = $state('');
</script>

<div class="app-layout">
  <!-- Sidebar Navigation -->
  <Sidebar bind:currentView={currentView} />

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
        <div class="badge-connected">
          <span class="pulse-dot"></span>
          <span>Websocket Connected</span>
        </div>
      </div>

      <div class="flex-align-center gap-6">
        <button class="icon-notif-btn">
          <span class="material-symbols-outlined">notifications</span>
          <span class="notif-badge"></span>
        </button>
        <button class="btn btn-primary btn-header-create">
          <span class="material-symbols-outlined text-[16px]">add_shopping_cart</span>
          Create Order
        </button>
        
        <div class="h-divider"></div>

        <div class="user-profile-btn">
          <img 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuA_nP4w_-6rLhOCn-laB06wufxDtzIesyvK7wbYd9XBleFfCiicq8Ra4ZzK8rDSf4Dd_2aNtwaS41nBeaG3M66CQLpibo8PyZFsnUJNrfQIQEc9Oos2lxbCncKAD_wNR2p9BQNzUW3vbwHx9Sidxw52D3Ge2cSE5F022QzY8ydyCZwRXcxmJEWai5VVLRMAJ2Nle5lGGZCL7iN32R6vvvWf-0rVEkWxixwZmf17Wyw-qnD02ikfGVLGN7Zk4TJYS7pldviyr23d7ko" 
            alt="Profile Avatar" 
            class="avatar" 
          />
        </div>
      </div>
    </header>

    <!-- Active View Router -->
    {#if currentView === 'inbox'}
      <InboxView />
    {:else if currentView === 'catalog'}
      <CatalogView />
    {:else if currentView === 'analytics'}
      <AnalyticsView />
    {:else if currentView === 'orders'}
      <OrdersView />
    {:else if currentView === 'settings'}
      <SettingsView />
    {/if}
  </main>
</div>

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
</style>
