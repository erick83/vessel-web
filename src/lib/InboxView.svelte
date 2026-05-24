<script>
  // Svelte 5 Runes
  let activeTab = $state('active'); // active, pending, closed
  let searchQuery = $state('');
  
  // Cart state
  let cart = $state([]);
  let cartTotal = $derived(cart.reduce((sum, item) => sum + (item.price * item.quantity), 0));
  
  // Modal states
  let isPaymentModalOpen = $state(false);
  let paymentMethod = $state('C2P');
  let paymentAmount = $state(45.00);
  let paymentPhone = $state('+58 412-555-0192');
  let paymentBank = $state('0102 - BCO VENEZUELA');
  
  // Simulation states
  let paymentLinkGenerated = $state(false);
  let isGreenAlertVisible = $state(false);
  let latestRef = $state('8291');
  let currentRef = $state('');
  
  // Search catalog state
  let catalogSearch = $state('');

  // Mock Catalog Products (from Vessel.md / Stitch data)
  const catalogProducts = [
    { id: 'bosch', name: 'Pastilla Bosch Corolla', price: 45.00, stock: 5, category: 'Braking', sku: 'BRK-552-L', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCDcVZDjz5981HmGg6HPWmS_nHxzMJkpGFa6tJhIJwrBVYhI6IQ50aeQndH-1WfhjW3rRlYtV_bKXdI22Ddh5LnLHvfzaj-LjsGqlZ4SI9E717PDuGyI4jRtYjtGjWSyaePmuiXsckmsredkDWyyBHkkJ_-fxehKEbfbtmaaDNaz-S1FWEubUE009ThBmWb3pp66hiY4oyID6hkFfHlN1iPOYacBwCyVTPicWGdYH-OA8DJwkr4cQ61jw907idE01rADuFuxItht_s' },
    { id: 'oem', name: 'Pastilla OEM Toyota', price: 85.00, stock: 42, category: 'Braking', sku: 'BRK-OEM-T', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBJxrV_9_qhoWCIdsGHnaAMHLtIfkE86Nl44F9IoNcFX6eoPUKvcRRWKF345VhR0_a-15A548NxpFDEQE7OfkHzbXoQHFwJbcn8sZjMuz7NP3LtWfw64rio0U7AlFsKBe_w-wpTiI6qmOA5-LaxbVE03x6HlPeyDG7aeGDEKkIORgP0t3yn_PEKIAyD0_DTYog_JGNW_eExfoR1-XwHgEzJZUaBYoa3hxVirSKc5IVZfmezGG0iaBT5vaIX1QsjKJQ0gH0JtXBeGvg' },
    { id: 'oil', name: 'Aceite Sintético 5W-30', price: 12.50, stock: 156, category: 'Lubricants', sku: 'OIL-990-P', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCV4vw746tDYaOxNJ8Z3vy-BspmO_7AhEgS3SUkJ9N44Ci0PQN-vOKV5TbOY-1bCyhPebZe-GL-DcAwkC-nwoCqIyB_ipnEa2OlaehmIwWFNd6xmXgbB8yx6BN_7O_kNFRdDaCngT-X4kqaV6GvwJYPJhZGaB1rERoJDM85ikYzn_oZfb2cmNps-gk3UmQUqmn1Awm-XlRI0pIJnMAMk4Xh7s_q8sLxxrUhuejFoCTXwMmOdCZsGehWZHWg9o-5r1b8ibWqkNJYtiA' },
    { id: 'turbo', name: 'Turbocharger V8 High-P', price: 1249.00, stock: 3, category: 'Engine Systems', sku: 'TRB-001-X', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCMppkKlF-YKgTEhfmDIYmW2B17LVYvYXtm3mYkjA64ShcfMk2if1bZm5GNoOKQ4iWzz-nNBd1Euu5tasdq9oOM4X9oaHPpqLVjaH3RnRAfNBp_4kqLWiSb7ek5EnPguZtWxWznADNemit-gSRowUQu6zfbJ7Wa1KjgID9_jvvX7wRkpaZ1LEV64gt_k14yJNVU5ZI5JxCIOFAnET-RQuR4yi5O3bOF5f_EmiZgM4_cihvj608AyRP1I6M3cip_8tQPyUTRO6C3Rw8' }
  ];

  // Active Chats Data
  let threads = $state([
    { id: 1, name: 'Carlos Mendoza', phone: '+58 412-555-0192', lastMessage: '¿Tienes la pastilla de freno Corolla 2015?', time: '14:22', unread: true, priority: 'High Priority', status: 'active', tags: ['VIP CLIENT', 'TOYOTA OWNER'] },
    { id: 2, name: 'Maria Silva', phone: '+58 416-555-0811', lastMessage: 'Confirmed payment of $45.00', time: '14:05', unread: false, priority: '', status: 'closed', tags: ['REGULAR'] },
    { id: 3, name: 'Distribuidora Autopartes', phone: '+58 212-555-3211', lastMessage: 'Typing...', time: '13:58', unread: false, priority: 'Medium', status: 'active', tags: ['WHOLESALER'] }
  ]);

  // Chat message history for Carlos Mendoza
  let messages = $state([
    { id: 1, sender: 'customer', text: 'Buenas tardes, ¿tienes disponibilidad de pastillas de freno para un Corolla 2015?', time: '14:15' },
    { id: 2, sender: 'agent', text: 'Hola Carlos, ¡un gusto saludarte! Sí, tenemos disponibilidad. Te envío las opciones que manejamos actualmente.', time: '14:16', read: true }
  ]);

  let newMessage = $state('');

  // Filtering products based on catalog search
  let filteredProducts = $derived(
    catalogProducts.filter(p => p.name.toLowerCase().includes(catalogSearch.toLowerCase()) || p.sku.toLowerCase().includes(catalogSearch.toLowerCase()))
  );

  // Cart operations
  function addToCart(product) {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    paymentAmount = cartTotal;
  }

  function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    paymentAmount = cartTotal;
  }

  function selectCarouselProduct(product) {
    addToCart(product);
  }

  // Send interactive catalog link
  function sendCatalogOptions() {
    messages.push({
      id: Date.now(),
      sender: 'agent',
      text: 'Opciones de Pastillas de Freno disponibles en Catálogo:',
      time: getCurrentTime(),
      isCarousel: true,
      products: [catalogProducts[0], catalogProducts[1]]
    });
  }

  // Create payment link (opens modal)
  function openPaymentModal() {
    paymentAmount = cartTotal > 0 ? cartTotal : 45.00;
    isPaymentModalOpen = true;
  }

  function generatePaymentLink() {
    paymentLinkGenerated = true;
    currentRef = Math.floor(1000 + Math.random() * 9000).toString();
    
    // Add payment link message to chat
    messages.push({
      id: Date.now(),
      sender: 'agent',
      text: `💳 Link de Pago Generado ($${paymentAmount.toFixed(2)}): https://pay.vessel.com/c2p/${currentRef}\nMétodo: Pago Móvil C2P / Banco: ${paymentBank.split(' - ')[1]} / Telf: ${paymentPhone}`,
      time: getCurrentTime(),
      isPaymentLink: true,
      amount: paymentAmount,
      ref: currentRef
    });
    
    isPaymentModalOpen = false;
  }

  // Simulate payment webhook receipt
  function simulateWebhookPayment() {
    if (!currentRef) {
      currentRef = latestRef;
      paymentAmount = 45.00;
    }
    
    // Show premium "Green Alert"
    isGreenAlertVisible = true;
    
    // Update active thread state to closed
    const mendoza = threads.find(t => t.id === 1);
    if (mendoza) {
      mendoza.status = 'closed';
      mendoza.lastMessage = `Confirmed payment of $${paymentAmount.toFixed(2)}`;
    }
    
    // Add success system message to chat
    messages.push({
      id: Date.now(),
      sender: 'system',
      text: `✅ Pago Móvil VALIDADO - Referencia: ${currentRef} - Estado: Venta Cerrada ($${paymentAmount.toFixed(2)}). Despacho ordenado.`,
      time: getCurrentTime()
    });
    
    // Reset states after alert
    cart = [];
    paymentLinkGenerated = false;
    
    // Auto-hide alert after 8 seconds (matching Stitch micro-interaction)
    setTimeout(() => {
      isGreenAlertVisible = false;
    }, 8000);
  }

  function handleSendMessage() {
    if (!newMessage.trim()) return;
    messages.push({
      id: Date.now(),
      sender: 'agent',
      text: newMessage,
      time: getCurrentTime(),
      read: false
    });
    const msg = newMessage;
    newMessage = '';
    
    // Simple automated response mock
    setTimeout(() => {
      const active = threads.find(t => t.id === 1);
      if (active && active.status === 'active') {
        messages.push({
          id: Date.now(),
          sender: 'customer',
          text: `Muchas gracias. ¿Si genero el Pago Móvil me despachan hoy mismo?`,
          time: getCurrentTime()
        });
      }
    }, 2000);
  }

  function getCurrentTime() {
    const now = new Date();
    return now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
  }
</script>

<div class="inbox-view">
  <!-- SUCCESS "GREEN ALERT" TOAST -->
  {#if isGreenAlertVisible}
    <div class="green-alert" id="payment-alert">
      <div class="alert-icon-wrapper">
        <span class="material-symbols-outlined alert-icon">check_circle</span>
      </div>
      <div class="alert-content">
        <h4 class="alert-title">Venta Cerrada</h4>
        <p class="alert-desc">Pago Móvil Recibido: ${paymentAmount.toFixed(2)} (Ref: {currentRef})</p>
      </div>
      <button class="alert-close" onclick={() => isGreenAlertVisible = false}>
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>
  {/if}

  <!-- COLUMN 1: THREAD LIST (320px) -->
  <section class="thread-column">
    <div class="thread-tabs">
      <button class="tab-btn {activeTab === 'active' ? 'active' : ''}" onclick={() => activeTab = 'active'}>
        Active ({threads.filter(t => t.status === 'active').length})
      </button>
      <button class="tab-btn {activeTab === 'pending' ? 'active' : ''}" onclick={() => activeTab = 'pending'}>
        Pending
      </button>
      <button class="tab-btn {activeTab === 'closed' ? 'active' : ''}" onclick={() => activeTab = 'closed'}>
        Closed ({threads.filter(t => t.status === 'closed').length})
      </button>
    </div>
    
    <div class="thread-list custom-scrollbar">
      {#each threads.filter(t => t.status === activeTab) as thread}
        <div class="thread-item {thread.id === 1 ? 'selected' : ''}">
          <div class="thread-item-header">
            <span class="thread-name">{thread.name}</span>
            <span class="thread-time font-data-mono">{thread.time}</span>
          </div>
          <p class="thread-msg">{thread.lastMessage}</p>
          <div class="thread-tags">
            <span class="tag-channel">WhatsApp</span>
            {#if thread.priority}
              <span class="tag-priority {thread.priority.includes('High') ? 'high' : 'medium'}">{thread.priority}</span>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </section>

  <!-- COLUMN 2: ACTIVE CHAT (FLUID) -->
  <section class="chat-column">
    <!-- Active Chat Header -->
    <header class="chat-header">
      <div class="chat-header-info">
        <div class="avatar-fallback">CM</div>
        <div>
          <h3 class="chat-title">Carlos Mendoza</h3>
          <div class="chat-subtitle">
            <span class="online-indicator"></span>
            <span>Online</span>
          </div>
        </div>
      </div>
      <div class="chat-actions">
        <button class="icon-btn" title="Call"><span class="material-symbols-outlined">call</span></button>
        <button class="icon-btn" title="Simulate payment from customer webhook" onclick={simulateWebhookPayment}>
          <span class="material-symbols-outlined" style="color: var(--action-green); font-weight: bold;">account_balance_wallet</span>
        </button>
        <button class="icon-btn" title="Options"><span class="material-symbols-outlined">more_vert</span></button>
      </div>
    </header>

    <!-- Chat Messages Area -->
    <div class="chat-messages custom-scrollbar">
      {#each messages as msg}
        {#if msg.sender === 'system'}
          <div class="system-message">
            <span>{msg.text}</span>
          </div>
        {:else}
          <div class="message-row {msg.sender === 'agent' ? 'row-right' : 'row-left'}">
            <div class="message-bubble {msg.sender === 'agent' ? 'bubble-right' : 'bubble-left'}">
              <p class="message-text">{msg.text}</p>
              
              <!-- Check if message is interactive product carousel -->
              {#if msg.isCarousel}
                <div class="chat-carousel custom-scrollbar">
                  {#each msg.products as prod}
                    <div class="carousel-card">
                      <img src={prod.image} alt={prod.name} class="carousel-img" />
                      <div class="carousel-body">
                        <h5 class="carousel-name">{prod.name}</h5>
                        <p class="carousel-price font-data-mono">${prod.price.toFixed(2)}</p>
                        <button class="carousel-btn" onclick={() => selectCarouselProduct(prod)}>
                          Select Option
                        </button>
                      </div>
                    </div>
                  {/each}
                </div>
              {/if}

              <!-- Check if message is payment link -->
              {#if msg.isPaymentLink}
                <div class="payment-link-bubble-box">
                  <div class="pay-box-header">
                    <span class="material-symbols-outlined">credit_card</span>
                    <span>Generado por Vessel API</span>
                  </div>
                  <div class="pay-box-body">
                    <div class="pay-box-row"><span>Total:</span><span class="font-data-mono font-bold">${msg.amount.toFixed(2)}</span></div>
                    <div class="pay-box-row"><span>Ref:</span><span class="font-data-mono">{msg.ref}</span></div>
                  </div>
                </div>
              {/if}
            </div>
            <span class="message-time">{msg.time}</span>
          </div>
        {/if}
      {/each}
    </div>

    <!-- Chat Input Area -->
    <footer class="chat-input-area">
      <div class="quick-btns">
        <button class="quick-btn" onclick={sendCatalogOptions}>
          <span class="material-symbols-outlined text-[16px]">bolt</span> Quick Catalog
        </button>
        <button class="quick-btn">
          <span class="material-symbols-outlined text-[16px]">attachment</span> File
        </button>
        <button class="quick-btn" onclick={openPaymentModal}>
          <span class="material-symbols-outlined text-[16px]">credit_card</span> Payment Link
        </button>
      </div>
      <div class="input-row">
        <div class="input-wrapper">
          <textarea 
            placeholder="Type a message..." 
            bind:value={newMessage}
            onkeydown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
          ></textarea>
          <button class="emoji-btn"><span class="material-symbols-outlined">sentiment_satisfied</span></button>
        </div>
        <button class="send-btn" onclick={handleSendMessage}>
          <span class="material-symbols-outlined">send</span>
        </button>
      </div>
    </footer>
  </section>

  <!-- COLUMN 3: CONTEXTUAL SIDEBAR (360px) -->
  <section class="context-column">
    <!-- Customer Profile -->
    <div class="sidebar-widget profile-widget">
      <h4 class="widget-title">Customer Profile</h4>
      <div class="profile-summary">
        <div class="profile-avatar">CM</div>
        <div>
          <h3 class="profile-name">Carlos Mendoza</h3>
          <p class="profile-phone">+58 412-555-0192</p>
        </div>
      </div>
      <div class="profile-tags">
        <span class="badge-tag">VIP CLIENT</span>
        <span class="badge-tag">TOYOTA OWNER</span>
        <button class="add-tag-btn">+ ADD TAG</button>
      </div>
      <div class="profile-stats">
        <div>
          <span class="stat-lbl">Lifetime Value</span>
          <span class="stat-val font-data-mono">$1,240.50</span>
        </div>
        <div>
          <span class="stat-lbl">Last Order</span>
          <span class="stat-val font-data-mono">12 Oct 2023</span>
        </div>
      </div>
    </div>

    <!-- Quick Catalog Search widget -->
    <div class="sidebar-widget catalog-widget">
      <div class="widget-header">
        <h4 class="widget-title">Quick Catalog</h4>
        <span class="material-symbols-outlined cursor-pointer">filter_list</span>
      </div>
      
      <div class="catalog-search-wrapper">
        <span class="material-symbols-outlined search-icon">search</span>
        <input 
          type="text" 
          placeholder="Search inventory..." 
          bind:value={catalogSearch} 
          class="catalog-search-input"
        />
      </div>

      <div class="quick-catalog-list custom-scrollbar">
        {#each filteredProducts as product}
          <div class="catalog-mini-card">
            <img src={product.image} alt={product.name} class="mini-card-img" />
            <div class="mini-card-info">
              <h5 class="mini-card-name">{product.name}</h5>
              <p class="mini-card-price font-data-mono">${product.price.toFixed(2)}</p>
            </div>
            <button class="mini-card-add-btn" onclick={() => addToCart(product)}>
              <span class="material-symbols-outlined">add</span>
            </button>
          </div>
        {/each}
      </div>
    </div>

    <!-- Cart Summary -->
    <div class="sidebar-widget cart-widget">
      <h4 class="widget-title">Current Order</h4>
      {#if cart.length === 0}
        <div class="empty-cart-state">
          <p>No items added to order yet.</p>
        </div>
      {:else}
        <div class="cart-items-list custom-scrollbar">
          {#each cart as item}
            <div class="cart-item-row">
              <span class="cart-item-qty">{item.quantity}x</span>
              <span class="cart-item-name">{item.name}</span>
              <span class="cart-item-price font-data-mono">${(item.price * item.quantity).toFixed(2)}</span>
              <button class="cart-item-remove" onclick={() => removeFromCart(item.id)}>
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
          {/each}
        </div>
      {/if}
      
      <div class="cart-footer">
        <div class="cart-total-row">
          <span>Total:</span>
          <span class="cart-total-val font-data-mono">${cartTotal.toFixed(2)}</span>
        </div>
        <button class="btn btn-navy w-full" disabled={cart.length === 0} onclick={openPaymentModal}>
          Review Order <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
        </button>
      </div>
    </div>
  </section>

  <!-- PAYMENT GENERATOR MODAL -->
  {#if isPaymentModalOpen}
    <div class="modal-overlay">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Crear Orden y Enlace de Pago</h3>
          <button class="close-modal-btn" onclick={() => isPaymentModalOpen = false}>
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <span class="form-label">Total Amount</span>
            <input type="number" class="form-input font-data-mono font-bold" bind:value={paymentAmount} step="0.01" />
          </div>
          <div class="form-group">
            <span class="form-label">Payment Gateway</span>
            <select class="form-select" bind:value={paymentMethod}>
              <option value="C2P">Pago Móvil C2P (Ramblay/PagoFlash)</option>
              <option value="BINANCE">Binance Pay (USDT)</option>
              <option value="TRANSFER">Bank Transfer (Local)</option>
            </select>
          </div>
          {#if paymentMethod === 'C2P'}
            <div class="form-group">
              <span class="form-label">Customer Mobile (Pago Móvil)</span>
              <input type="text" class="form-input" bind:value={paymentPhone} />
            </div>
            <div class="form-group">
              <span class="form-label">Customer Bank</span>
              <select class="form-select" bind:value={paymentBank}>
                <option value="0102 - BCO VENEZUELA">0102 - BANCO DE VENEZUELA</option>
                <option value="0108 - PROVINCIAL">0108 - PROVINCIAL</option>
                <option value="0134 - BANESCO">0134 - BANESCO</option>
                <option value="0172 - BANCAMIGA">0172 - BANCAMIGA</option>
              </select>
            </div>
          {/if}
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick={() => isPaymentModalOpen = false}>Cancel</button>
          <button class="btn btn-primary" onclick={generatePaymentLink}>Generar Link de Pago</button>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .inbox-view {
    display: flex;
    flex-grow: 1;
    height: 100%;
    overflow: hidden;
    position: relative;
    background-color: var(--vessel-light);
  }

  /* Column 1: Thread List */
  .thread-column {
    width: 320px;
    border-right: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    background-color: var(--surface-container-lowest);
    flex-shrink: 0;
  }
  .thread-tabs {
    display: flex;
    gap: 8px;
    padding: 12px;
    border-bottom: 1px solid var(--border-subtle);
  }
  .tab-btn {
    flex: 1;
    padding: 6px;
    font-size: 11px;
    font-weight: 600;
    border: none;
    border-radius: var(--radius-sm);
    background-color: transparent;
    color: var(--on-surface-variant);
    cursor: pointer;
    transition: all 0.2s;
  }
  .tab-btn.active {
    background-color: var(--surface-container-high);
    color: var(--primary);
  }
  .thread-list {
    flex-grow: 1;
    overflow-y: auto;
  }
  .thread-item {
    padding: 16px;
    border-bottom: 1px solid var(--border-subtle);
    cursor: pointer;
    border-left: 4px solid transparent;
    transition: background-color 0.2s;
  }
  .thread-item:hover {
    background-color: var(--vessel-light);
  }
  .thread-item.selected {
    background-color: rgba(0, 81, 213, 0.05);
    border-left-color: var(--secondary);
  }
  .thread-item-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }
  .thread-name {
    font-size: 13px;
    font-weight: 700;
    color: var(--on-surface);
  }
  .thread-time {
    font-size: 11px;
    color: var(--on-surface-variant);
  }
  .thread-msg {
    font-size: 12px;
    color: var(--on-surface-variant);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .thread-tags {
    display: flex;
    gap: 6px;
    margin-top: 8px;
  }
  .tag-channel {
    font-size: 9px;
    font-weight: 700;
    padding: 2px 6px;
    background-color: rgba(0, 81, 213, 0.08);
    color: var(--secondary);
    border-radius: var(--radius-sm);
    text-transform: uppercase;
  }
  .tag-priority {
    font-size: 9px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: var(--radius-sm);
    text-transform: uppercase;
  }
  .tag-priority.high {
    background-color: rgba(245, 158, 11, 0.08);
    color: var(--status-warning);
  }
  .tag-priority.medium {
    background-color: var(--surface-container);
    color: var(--on-surface-variant);
  }

  /* Column 2: Active Chat */
  .chat-column {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    background-color: var(--surface);
    height: 100%;
    position: relative;
  }
  .chat-header {
    height: 60px;
    background-color: white;
    border-bottom: 1px solid var(--border-subtle);
    padding: 0 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }
  .chat-header-info {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .avatar-fallback {
    width: 36px;
    height: 36px;
    background-color: var(--secondary-container);
    color: white;
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 13px;
  }
  .chat-title {
    font-size: 14px;
    font-weight: 700;
  }
  .chat-subtitle {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--on-surface-variant);
  }
  .online-indicator {
    width: 6px;
    height: 6px;
    background-color: var(--action-green);
    border-radius: var(--radius-full);
  }
  .chat-actions {
    display: flex;
    gap: 8px;
  }
  .icon-btn {
    width: 34px;
    height: 34px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background-color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--on-surface-variant);
    transition: all 0.2s;
  }
  .icon-btn:hover {
    background-color: var(--vessel-light);
    color: var(--on-surface);
  }

  /* Messages List */
  .chat-messages {
    flex-grow: 1;
    overflow-y: auto;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    background-color: var(--vessel-light);
  }
  .system-message {
    align-self: center;
    background-color: var(--surface-container);
    padding: 6px 12px;
    border-radius: var(--radius-full);
    font-size: 11px;
    font-weight: 600;
    color: var(--on-surface-variant);
    text-align: center;
    max-width: 80%;
  }
  .message-row {
    display: flex;
    flex-direction: column;
    max-width: 75%;
  }
  .row-left {
    align-self: flex-start;
  }
  .row-right {
    align-self: flex-end;
    align-items: flex-end;
  }
  .message-bubble {
    padding: 12px 16px;
    border-radius: var(--radius-lg);
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
    font-size: 13px;
    line-height: 1.45;
  }
  .bubble-left {
    background-color: white;
    color: var(--on-surface);
    border-top-left-radius: 0;
    border: 1px solid var(--border-subtle);
  }
  .bubble-right {
    background-color: var(--secondary);
    color: white;
    border-top-right-radius: 0;
  }
  .message-time {
    font-size: 10px;
    color: var(--on-surface-variant);
    margin-top: 4px;
  }

  /* Chat Carousel */
  .chat-carousel {
    display: flex;
    gap: 12px;
    overflow-x: auto;
    padding-bottom: 8px;
    margin-top: 12px;
    max-width: 460px;
  }
  .carousel-card {
    min-width: 180px;
    max-width: 180px;
    background-color: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    box-shadow: 0 2px 4px rgba(0,0,0,0.02);
  }
  .carousel-img {
    width: 100%;
    height: 100px;
    object-fit: cover;
  }
  .carousel-body {
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .carousel-name {
    font-size: 11px;
    font-weight: 700;
    color: var(--on-surface);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .carousel-price {
    font-size: 11px;
    color: var(--secondary);
    font-weight: 600;
  }
  .carousel-btn {
    width: 100%;
    margin-top: 6px;
    padding: 6px;
    background-color: var(--vessel-light);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
    color: var(--on-surface);
    transition: background-color 0.2s;
  }
  .carousel-btn:hover {
    background-color: var(--secondary-container);
    color: white;
    border-color: var(--secondary);
  }

  /* Payment Link Bubble UI */
  .payment-link-bubble-box {
    margin-top: 10px;
    background-color: rgba(255, 255, 255, 0.15);
    border: 1px dashed rgba(255, 255, 255, 0.4);
    border-radius: var(--radius-md);
    padding: 10px;
    width: 240px;
  }
  .pay-box-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 10px;
    font-weight: 700;
    opacity: 0.9;
    border-bottom: 1px solid rgba(255,255,255,0.2);
    padding-bottom: 4px;
    margin-bottom: 6px;
  }
  .pay-box-header .material-symbols-outlined {
    font-size: 14px;
  }
  .pay-box-body {
    font-size: 11px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .pay-box-row {
    display: flex;
    justify-content: space-between;
  }

  /* Chat Input footer */
  .chat-input-area {
    background-color: white;
    border-top: 1px solid var(--border-subtle);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex-shrink: 0;
  }
  .quick-btns {
    display: flex;
    gap: 8px;
  }
  .quick-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    border-radius: var(--radius-full);
    border: 1px solid var(--border-subtle);
    background-color: white;
    font-size: 11px;
    font-weight: 600;
    color: var(--on-surface-variant);
    cursor: pointer;
    transition: all 0.2s;
  }
  .quick-btn:hover {
    background-color: var(--vessel-light);
    color: var(--on-surface);
  }
  .input-row {
    display: flex;
    align-items: flex-end;
    gap: 12px;
  }
  .input-wrapper {
    flex-grow: 1;
    position: relative;
    background-color: var(--vessel-light);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    display: flex;
    padding: 8px 12px;
  }
  .input-wrapper textarea {
    width: 100%;
    background: none;
    border: none;
    outline: none;
    resize: none;
    font-size: 13px;
    font-family: var(--font-sans);
    line-height: 1.4;
    height: 36px;
    max-height: 100px;
    padding-right: 32px;
  }
  .emoji-btn {
    position: absolute;
    right: 12px;
    bottom: 8px;
    background: none;
    border: none;
    color: var(--on-surface-variant);
    cursor: pointer;
  }
  .send-btn {
    width: 44px;
    height: 44px;
    background-color: var(--secondary);
    color: white;
    border-radius: var(--radius-lg);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 4px 6px rgba(0, 81, 213, 0.15);
    transition: transform 0.1s;
  }
  .send-btn:active {
    transform: scale(0.95);
  }

  /* Column 3: Contextual Sidebar */
  .context-column {
    width: 360px;
    border-left: 1px solid var(--border-subtle);
    background-color: white;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    flex-shrink: 0;
  }
  .sidebar-widget {
    padding: 20px;
    border-bottom: 1px solid var(--border-subtle);
  }
  .widget-title {
    font-size: 11px;
    font-weight: 700;
    color: var(--on-surface-variant);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 12px;
  }
  .widget-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .widget-header .material-symbols-outlined {
    font-size: 18px;
    color: var(--on-surface-variant);
  }

  /* Profile Widget */
  .profile-summary {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 16px;
  }
  .profile-avatar {
    width: 56px;
    height: 56px;
    background-color: var(--vessel-light);
    border: 1px solid var(--border-subtle);
    color: var(--secondary);
    font-size: 20px;
    font-weight: 700;
    border-radius: var(--radius-lg);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .profile-name {
    font-size: 15px;
    font-weight: 800;
  }
  .profile-phone {
    font-size: 12px;
    color: var(--on-surface-variant);
  }
  .profile-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 16px;
  }
  .badge-tag {
    font-size: 9px;
    font-weight: 700;
    background-color: var(--surface-container);
    padding: 3px 8px;
    border-radius: var(--radius-sm);
    color: var(--on-surface);
  }
  .add-tag-btn {
    font-size: 9px;
    font-weight: 700;
    border: 1px dashed var(--outline-variant);
    padding: 3px 8px;
    border-radius: var(--radius-sm);
    color: var(--on-surface-variant);
    background: none;
    cursor: pointer;
  }
  .profile-stats {
    display: grid;
    grid-cols: 2;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    border-top: 1px solid var(--border-subtle);
    padding-top: 12px;
  }
  .stat-lbl {
    font-size: 9px;
    text-transform: uppercase;
    font-weight: 700;
    color: var(--on-surface-variant);
    display: block;
  }
  .stat-val {
    font-size: 13px;
    font-weight: 700;
    margin-top: 2px;
    display: block;
  }

  /* Catalog Widget */
  .catalog-search-wrapper {
    position: relative;
    margin-bottom: 12px;
  }
  .catalog-search-wrapper .search-icon {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 18px;
    color: var(--on-surface-variant);
  }
  .catalog-search-input {
    width: 100%;
    padding: 6px 12px 6px 32px;
    background-color: var(--vessel-light);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    font-size: 12px;
    outline: none;
  }
  .quick-catalog-list {
    max-height: 180px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .catalog-mini-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    transition: all 0.2s;
  }
  .catalog-mini-card:hover {
    border-color: var(--secondary);
  }
  .mini-card-img {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-sm);
    object-fit: cover;
  }
  .mini-card-info {
    flex-grow: 1;
    min-width: 0;
  }
  .mini-card-name {
    font-size: 11px;
    font-weight: 700;
    color: var(--on-surface);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mini-card-price {
    font-size: 10px;
    color: var(--secondary);
    margin-top: 2px;
  }
  .mini-card-add-btn {
    width: 26px;
    height: 26px;
    border-radius: var(--radius-full);
    border: none;
    background-color: var(--vessel-light);
    color: var(--on-surface-variant);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
  }
  .catalog-mini-card:hover .mini-card-add-btn {
    background-color: var(--secondary);
    color: white;
  }
  .mini-card-add-btn .material-symbols-outlined {
    font-size: 16px;
  }

  /* Cart Summary Widget */
  .cart-widget {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    border-bottom: none;
    min-height: 200px;
  }
  .empty-cart-state {
    flex-grow: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--on-surface-variant);
    font-size: 12px;
    text-align: center;
  }
  .cart-items-list {
    flex-grow: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-right: 4px;
    margin-bottom: 12px;
  }
  .cart-item-row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    padding: 4px 0;
  }
  .cart-item-qty {
    font-weight: 700;
    color: var(--on-surface-variant);
  }
  .cart-item-name {
    flex-grow: 1;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cart-item-price {
    font-weight: 700;
  }
  .cart-item-remove {
    background: none;
    border: none;
    color: var(--on-surface-variant);
    cursor: pointer;
    display: flex;
    align-items: center;
  }
  .cart-item-remove .material-symbols-outlined {
    font-size: 14px;
  }
  .cart-item-remove:hover {
    color: var(--status-error);
  }
  .cart-footer {
    margin-top: auto;
    border-top: 1px solid var(--border-subtle);
    padding-top: 12px;
  }
  .cart-total-row {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 12px;
  }
  .cart-total-val {
    font-size: 14px;
    color: var(--primary);
  }

  /* Modal Details */
  .modal-header {
    padding: 16px 20px;
    border-bottom: 1px solid var(--border-subtle);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .modal-header h3 {
    font-size: 14px;
    font-weight: 700;
  }
  .close-modal-btn {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--on-surface-variant);
  }
  .modal-body {
    padding: 20px;
  }
  .modal-footer {
    padding: 16px 20px;
    background-color: var(--vessel-light);
    border-top: 1px solid var(--border-subtle);
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }
</style>
