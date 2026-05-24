<script>
  let { currentView = $bindable() } = $props();

  const menuItems = [
    { id: 'inbox', label: 'Inbox', icon: 'chat' },
    { id: 'catalog', label: 'Catalog', icon: 'inventory_2' },
    { id: 'analytics', label: 'Analytics', icon: 'bar_chart' },
    { id: 'orders', label: 'Orders', icon: 'receipt_long' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ];
</script>

<aside class="sidebar">
  <div class="sidebar-header">
    <h1 class="sidebar-title">Vessel CRM</h1>
    <p class="sidebar-subtitle">Enterprise Retail</p>
  </div>
  <nav class="sidebar-nav">
    {#each menuItems as item}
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
    <button class="sidebar-link">
      <span class="material-symbols-outlined">help_outline</span>
      <span>Support</span>
    </button>
    <button class="sidebar-link">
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
</style>
