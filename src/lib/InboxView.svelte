<script>
  import { onMount } from 'svelte';

// Svelte 5 Props and Runes
  /**
   * @typedef {Object} InboxProps
   * @property {import('../types').User | null} [currentUser]
   * @property {string} [activeTenantId]
   */

  /** @type {InboxProps} */
  let { currentUser = null, activeTenantId = '' } = $props();

  // Fallback to localStorage if currentUser is not passed
  let localUser = null;
  const auth = localStorage.getItem('vessel_auth');
  if (auth) {
    try {
      localUser = JSON.parse(auth).user;
    } catch (e) {}
  }

  // Reactive user reference
  const user = $derived(currentUser || localUser);

  /** @type {'active' | 'pending' | 'closed'} */
  let activeTab = $state('active');
  /** @type {string} */
  let searchQuery = $state('');
  
  // Cart state
  /** @type {Array<any>} */
  let cart = $state([]);
  /** @type {number} */
  let cartTotal = $derived(cart.reduce((sum, item) => sum + (item.price * item.quantity), 0));
  
  // Modal states
  /** @type {boolean} */
  let isPaymentModalOpen = $state(false);
  /** @type {string} */
  let paymentMethod = $state('C2P');
  /** @type {number} */
  let paymentAmount = $state(45.00);
  /** @type {string} */
  let paymentPhone = $state('+58 412-555-0192');
  /** @type {string} */
  let paymentBank = $state('0102');
  
  // Simulation states
  /** @type {boolean} */
  let paymentLinkGenerated = $state(false);
  /** @type {boolean} */
  let isGreenAlertVisible = $state(false);
  /** @type {string} */
  let latestRef = $state('8291');
  /** @type {string} */
  let currentRef = $state('');
  
  // Search catalog state
  /** @type {string} */
  let catalogSearch = $state('');

  // Mode states
  /** @type {boolean} */
  let isOfflineMode = $state(false);

  // Options dropdown state
  /** @type {boolean} */
  let showOptionsDropdown = $state(false);

  // Active Threads & Messages
  /** @type {string | number | null} */
  let activeThreadId = $state(null);
  /** @type {any[]} */
  let threads = $state([]);
  /** @type {any[]} */
  let messages = $state([]);
  /** @type {any[]} */
  let catalogProducts = $state([]);
  
  /** @type {string} */
  let newMessage = $state('');

  // Mock catalog products fallback (Aligned with seed database IDs)
  const mockCatalogProducts = [
    { id: 'dddddddd-dddd-dddd-dddd-dddddddddd01', name: 'Brake Pad Set - Toyota Corolla 2015', price: 45.00, stock: 40, category: 'Braking', sku: 'BP-TOY-2015', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCDcVZDjz5981HmGg6HPWmS_nHxzMJkpGFa6tJhIJwrBVYhI6IQ50aeQndH-1WfhjW3rRlYtV_bKXdI22Ddh5LnLHvfzaj-LjsGqlZ4SI9E717PDuGyI4jRtYjtGjWSyaePmuiXsckmsredkDWyyBHkkJ_-fxehKEbfbtmaaDNaz-S1FWEubUE009ThBmWb3pp66hiY4oyID6hkFfHlN1iPOYacBwCyVTPicWGdYH-OA8DJwkr4cQ61jw907idE01rADuFuxItht_s' },
    { id: 'dddddddd-dddd-dddd-dddd-dddddddddd02', name: 'Brake Disc - Front', price: 65.00, stock: 15, category: 'Braking', sku: 'BD-FRONT-001', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBJxrV_9_qhoWCIdsGHnaAMHLtIfkE86Nl44F9IoNcFX6eoPUKvcRRWKF345VhR0_a-15A548NxpFDEQE7OfkHzbXoQHFwJbcn8sZjMuz7NP3LtWfw64rio0U7AlFsKBe_w-wpTiI6qmOA5-LaxbVE03x6HlPeyDG7aeGDEKkIORgP0t3yn_PEKIAyD0_DTYog_JGNW_eExfoR1-XwHgEzJZUaBYoa3hxVirSKc5IVZfmezGG0iaBT5vaIX1QsjKJQ0gH0JtXBeGvg' },
    { id: 'dddddddd-dddd-dddd-dddd-dddddddddd03', name: 'Oil Filter - Universal', price: 8.50, stock: 200, category: 'Engine Systems', sku: 'OF-UNI-001', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCV4vw746tDYaOxNJ8Z3vy-BspmO_7AhEgS3SUkJ9N44Ci0PQN-vOKV5TbOY-1bCyhPebZe-GL-DcAwkC-nwoCqIyB_ipnEa2OlaehmIwWFNd6xmXgbB8yx6BN_7O_kNFRdDaCngT-X4kqaV6GvwJYPJhZGaB1rERoJDM85ikYzn_oZfb2cmNps-gk3UmQUqmn1Awm-XlRI0pIJnMAMk4Xh7s_q8sLxxrUhuejFoCTXwMmOdCZsGehWZHWg9o-5r1b8ibWqkNJYtiA' },
    { id: 'dddddddd-dddd-dddd-dddd-dddddddddd04', name: 'Spark Plug Set (4pcs)', price: 22.00, stock: 60, category: 'Engine Systems', sku: 'SP-SET-001', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCMppkKlF-YKgTEhfmDIYmW2B17LVYvYXtm3mYkjA64ShcfMk2if1bZm5GNoOKQ4iWzz-nNBd1Euu5tasdq9oOM4X9oaHPpqLVjaH3RnRAfNBp_4kqLWiSb7ek5EnPguZtWxWznADNemit-gSRowUQu6zfbJ7Wa1KjgID9_jvvX7wRkpaZ1LEV64gt_k14yJNVU5ZI5JxCIOFAnET-RQuR4yi5O3bOF5f_EmiZgM4_cihvj608AyRP1I6M3cip_8tQPyUTRO6C3Rw8' }
  ];

  // Mock threads fallback (Aligned with seed database customer IDs)
  const mockThreads = [
    { id: '550e8400-e29b-41d4-a716-446655440003', customerId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: 'Pedro Ramirez', phone: '+58 414-123-4567', lastMessage: '¿Tienes la pastilla de freno Corolla 2015?', time: '14:22', unread: true, priority: 'High Priority', status: 'active', tags: ['VIP CLIENT', 'TOYOTA OWNER'] },
    { id: '550e8400-e29b-41d4-a716-446655440004', customerId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', name: 'Ana Martinez', phone: '+58 424-123-4568', lastMessage: 'Confirmed payment of $45.00', time: '14:05', unread: false, priority: '', status: 'closed', tags: ['NEW'] },
    { id: '550e8400-e29b-41d4-a716-446655440005', customerId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', name: 'Distribuidora Autopartes', phone: '+58 212-555-3211', lastMessage: 'Typing...', time: '13:58', unread: false, priority: 'Medium', status: 'active', tags: ['WHOLESALER'] }
  ];

  // Mock messages fallback
  const mockMessages = [
    { id: 'm1', sender: 'customer', text: 'Buenas tardes, ¿tienes disponibilidad de pastillas de freno para un Corolla 2015?', time: '14:15' },
    { id: 'm2', sender: 'agent', text: 'Hola Pedro, ¡un gusto saludarte! Sí, tenemos disponibilidad. Te envío las opciones que manejamos actualmente.', time: '14:16', read: true }
  ];

  // Derived active thread reference
  const activeThread = $derived(threads.find(t => t.id === activeThreadId));

  // Search catalog filter logic (active when offline, otherwise search queries API)
  /** @type {any[]} */
  let filteredProducts = $derived(
    isOfflineMode 
      ? mockCatalogProducts.filter(p => p.name.toLowerCase().includes(catalogSearch.toLowerCase()) || p.sku.toLowerCase().includes(catalogSearch.toLowerCase()))
      : catalogProducts
  );

  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1';

  /**
   * Get headers for authenticated API requests
   */
  function getHeaders() {
    const auth = localStorage.getItem('vessel_auth');
    if (auth) {
      try {
        const data = JSON.parse(auth);
        return {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${data.token}`
        };
      } catch (e) {
        // Fall through
      }
    }
    return { 'Content-Type': 'application/json' };
  }

  /**
   * HTTP Client Utility
   * @param {string} path
   * @param {RequestInit} [options]
   */
  async function apiCall(path, options = {}) {
    const headers = getHeaders();
    let url = `${API_BASE}${path}`;

    // Handle System Admin tenant override if activeTenantId is set
    if (user?.role === 'system_admin' && activeTenantId) {
      try {
        const urlObj = new URL(url);
        urlObj.searchParams.set('tenant_id', activeTenantId);
        url = urlObj.toString();
      } catch (e) {
        // Fallback for simple URL concatenation
        const separator = url.includes('?') ? '&' : '?';
        url = `${url}${separator}tenant_id=${activeTenantId}`;
      }
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...headers,
          ...options.headers
        }
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.error?.message || `Request failed (${response.status})`);
      }
      if (response.status === 204) return null;
      return await response.json();
    } catch (e) {
      console.warn(`API call to ${path} failed, falling back to offline mock mode:`, e);
      isOfflineMode = true;
      throw e;
    }
  }

  // Format timestamp to HH:MM
  /**
   * @param {string} isoString
   */
  function formatTime(isoString) {
    try {
      const d = new Date(isoString);
      return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
    } catch (e) {
      return '';
    }
  }

  // Decode Base64 and parse message payloads (Go []byte JSON serialization)
  /**
   * @param {any} payload
   */
  function parsePayload(payload) {
    if (!payload) return null;
    if (typeof payload === 'object') return payload;
    try {
      const decoded = atob(payload);
      return JSON.parse(decoded);
    } catch (e) {
      try {
        return JSON.parse(payload);
      } catch (e2) {
        console.warn('Failed to parse message payload:', payload, e2);
        return null;
      }
    }
  }

  // Fetch product details for carousel cards asynchronously
  /**
   * @param {string} id
   */
  async function fetchProductDetail(id) {
    try {
      const res = await apiCall(`/catalog/products/${id}`);
      if (res) {
        return {
          id: res.id,
          name: res.name,
          price: res.price,
          stock: res.stock,
          category: res.category_name || '',
          sku: res.sku,
          image: res.image_url || 'https://lh3.googleusercontent.com/aida-public/AB6AXuCDcVZDjz5981HmGg6HPWmS_nHxzMJkpGFa6tJhIJwrBVYhI6IQ50aeQndH-1WfhjW3rRlYtV_bKXdI22Ddh5LnLHvfzaj-LjsGqlZ4SI9E717PDuGyI4jRtYjtGjWSyaePmuiXsckmsredkDWyyBHkkJ_-fxehKEbfbtmaaDNaz-S1FWEubUE009ThBmWb3pp66hiY4oyID6hkFfHlN1iPOYacBwCyVTPicWGdYH-OA8DJwkr4cQ61jw907idE01rADuFuxItht_s'
        };
      }
    } catch (e) {
      console.warn("Failed to fetch product details for", id, e);
    }
    return null;
  }

  // Normalize API Thread to UI format
  /**
   * @param {any} apiThread
   */
  function normalizeThread(apiThread) {
    return {
      id: apiThread.id,
      customerId: apiThread.customer?.id || apiThread.customer_id || '',
      name: apiThread.customer?.full_name || 'Customer',
      phone: apiThread.customer?.phone || '',
      lastMessage: apiThread.last_message || apiThread.last_message?.body || '',
      time: apiThread.last_message_at ? formatTime(apiThread.last_message_at) : (apiThread.last_message?.created_at ? formatTime(apiThread.last_message.created_at) : ''),
      unread: (apiThread.unread_count || 0) > 0,
      priority: apiThread.priority || '',
      status: apiThread.status || 'active',
      tags: apiThread.tags || apiThread.customer?.tags || []
    };
  }

  // Normalize API Message to UI format
  /**
   * @param {any} apiMsg
   */
  function normalizeMessage(apiMsg) {
    const isCarousel = apiMsg.message_type === 'carousel';
    const isPaymentLink = apiMsg.message_type === 'payment_link';
    let products = [];
    let amount = 0;
    let ref = '';

    const payload = parsePayload(apiMsg.payload);
    if (payload) {
      if (isCarousel) {
        const prodIds = payload.products || payload.product_ids || [];
        products = prodIds.map(id => {
          const found = catalogProducts.find(p => p.id === id);
          if (found) return found;
          const mockFound = mockCatalogProducts.find(p => p.id === id);
          if (mockFound) return mockFound;

          // Create placeholder and fetch asynchronously
          const placeholder = { id, name: 'Cargando producto...', price: 0, stock: 0, image: '', sku: '' };
          fetchProductDetail(id).then(realProd => {
            if (realProd) {
              Object.assign(placeholder, realProd);
              messages = [...messages];
            }
          });
          return placeholder;
        });
      } else if (isPaymentLink) {
        amount = payload.amount || 0;
        ref = payload.ref || '';
      }
    }

    return {
      id: apiMsg.id,
      sender: apiMsg.sender_type || 'system',
      text: apiMsg.body || '',
      time: formatTime(apiMsg.created_at),
      isCarousel,
      products,
      isPaymentLink,
      amount,
      ref
    };
  }

  /**
   * Fetch threads from API
   */
  async function fetchThreads() {
    try {
      const res = await apiCall(`/threads?status=${activeTab}`);
      if (res && res.data) {
        threads = res.data.map(normalizeThread);
        isOfflineMode = false;
      }
    } catch (e) {
      // Fallback
      threads = mockThreads;
    }
  }

  /**
   * Fetch messages for active thread
   * @param {string | number} threadId
   */
  async function fetchMessages(threadId) {
    try {
      const res = await apiCall(`/threads/${threadId}/messages`);
      if (res && res.data) {
        // Reverse array to render chronologically (newest at bottom)
        messages = res.data.slice().reverse().map(normalizeMessage);
      }
    } catch (e) {
      // Fallback
      messages = mockMessages;
    }
  }

  /**
   * Fetch catalog products matching the search query
   */
  async function fetchCatalog() {
    try {
      const res = await apiCall(`/catalog/products?search=${catalogSearch}`);
      if (res && res.data) {
        catalogProducts = res.data.map(p => ({
          id: p.id,
          name: p.name,
          price: p.price,
          stock: p.stock,
          category: p.category_id || '',
          sku: p.sku,
          image: p.image_url || 'https://lh3.googleusercontent.com/aida-public/AB6AXuCDcVZDjz5981HmGg6HPWmS_nHxzMJkpGFa6tJhIJwrBVYhI6IQ50aeQndH-1WfhjW3rRlYtV_bKXdI22Ddh5LnLHvfzaj-LjsGqlZ4SI9E717PDuGyI4jRtYjtGjWSyaePmuiXsckmsredkDWyyBHkkJ_-fxehKEbfbtmaaDNaz-S1FWEubUE009ThBmWb3pp66hiY4oyID6hkFfHlN1iPOYacBwCyVTPicWGdYH-OA8DJwkr4cQ61jw907idE01rADuFuxItht_s'
        }));
      }
    } catch (e) {
      // Offline fallback is handled reactively by filteredProducts derived state
    }
  }

  // Fetch individual thread details from the backend
  /**
   * @param {string | number} threadId
   */
  async function fetchThreadDetail(threadId) {
    try {
      const res = await apiCall(`/threads/${threadId}`);
      if (res) {
        const idx = threads.findIndex(t => t.id === threadId);
        const normalized = normalizeThread(res);
        if (idx !== -1) {
          threads[idx] = normalized;
        } else {
          threads.push(normalized);
        }
      }
    } catch (e) {
      console.warn("Failed to fetch thread detail for", threadId, e);
    }
  }

  // Handle selecting a thread
  /**
   * @param {string | number} threadId
   */
  function selectThread(threadId) {
    activeThreadId = threadId;
    fetchMessages(threadId);
    fetchThreadDetail(threadId);
    
    // Pre-fill payment phone number from customer phone
    const selected = threads.find(t => t.id === threadId);
    if (selected && selected.phone) {
      paymentPhone = selected.phone;
    }
  }

  // Change thread priority on the backend
  /**
   * @param {'high' | 'medium' | 'low'} priority
   */
  async function changePriority(priority) {
    if (!activeThreadId) return;
    showOptionsDropdown = false;
    try {
      await apiCall(`/threads/${activeThreadId}/priority`, {
        method: 'PUT',
        body: JSON.stringify({ priority })
      });
      fetchThreads();
    } catch (e) {
      // Fallback
      const active = threads.find(t => t.id === activeThreadId);
      if (active) {
        active.priority = priority.toUpperCase();
      }
    }
  }

  // Change thread status on the backend
  /**
   * @param {'active' | 'pending' | 'closed'} status
   */
  async function changeStatus(status) {
    if (!activeThreadId) return;
    showOptionsDropdown = false;
    try {
      await apiCall(`/threads/${activeThreadId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      fetchThreads();
      
      // If thread is no longer in current tab, auto-select next
      setTimeout(() => {
        const active = threads.find(t => t.id === activeThreadId);
        if (active && active.status !== activeTab) {
          const tabThreads = threads.filter(t => t.status === activeTab);
          if (tabThreads.length > 0) {
            selectThread(tabThreads[0].id);
          } else {
            activeThreadId = null;
            messages = [];
          }
        }
      }, 150);
    } catch (e) {
      // Fallback
      const active = threads.find(t => t.id === activeThreadId);
      if (active) {
        active.status = status;
        fetchThreads();
      }
    }
  }

  // Assign active thread to the current logged-in agent
  async function assignToMe() {
    if (!activeThreadId || !user) return;
    showOptionsDropdown = false;
    try {
      await apiCall(`/threads/${activeThreadId}/assign`, {
        method: 'PUT',
        body: JSON.stringify({ agent_id: user.id, method: 'manual' })
      });
      fetchThreads();
    } catch (e) {
      console.warn("Failed to manually assign thread:", e);
    }
  }

  // Watch tab and tenant updates reactively
  $effect(() => {
    const tab = activeTab;
    const tenant = activeTenantId;
    fetchThreads().then(() => {
      // Auto-select first thread in the current active tab
      const filtered = threads.filter(t => t.status === activeTab);
      if (filtered.length > 0) {
        const exists = filtered.some(t => t.id === activeThreadId);
        if (!exists) {
          selectThread(filtered[0].id);
        }
      } else {
        activeThreadId = null;
        messages = [];
      }
    });
  });

  // Watch catalog search and tenant updates reactively
  $effect(() => {
    const search = catalogSearch;
    const tenant = activeTenantId;
    if (catalogSearch !== undefined) {
      fetchCatalog();
    }
  });

  // Cart operations
  /**
   * @param {any} product
   */
  function addToCart(product) {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    paymentAmount = cartTotal;
  }

  /**
   * @param {string} productId
   */
  function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    paymentAmount = cartTotal;
  }

  /**
   * @param {any} product
   */
  function selectCarouselProduct(product) {
    addToCart(product);
  }

  // Send interactive catalog link
  async function sendCatalogOptions() {
    if (!activeThreadId) return;
    
    // Choose catalog items to send (first two)
    const items = isOfflineMode ? mockCatalogProducts : catalogProducts;
    if (items.length === 0) return;
    
    const prodIds = [items[0].id];
    if (items[1]) prodIds.push(items[1].id);

    try {
      await apiCall(`/threads/${activeThreadId}/messages/carousel`, {
        method: 'POST',
        body: JSON.stringify({ product_ids: prodIds })
      });
      fetchMessages(activeThreadId);
    } catch (e) {
      // Fallback
      messages.push({
        id: Date.now().toString(),
        sender: 'agent',
        text: 'Opciones de Pastillas de Freno disponibles en Catálogo:',
        time: getCurrentTime(),
        isCarousel: true,
        products: [mockCatalogProducts[0], mockCatalogProducts[1]]
      });
    }
  }

  // Create payment link (opens modal)
  function openPaymentModal() {
    paymentAmount = cartTotal > 0 ? cartTotal : 45.00;
    isPaymentModalOpen = true;
  }

  async function generatePaymentLink() {
    if (!activeThreadId) return;
    paymentLinkGenerated = true;
    currentRef = 'vsl_' + Math.floor(1000 + Math.random() * 9000).toString() + '_' + Date.now().toString().slice(-4);

    try {
      // Determine customer ID from active thread
      const customerId = activeThread?.customerId || 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

      // Simulate/create order
      const orderRes = await apiCall('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: customerId,
          thread_id: activeThreadId,
          items: cart.map(c => ({ product_id: c.id, qty: c.quantity })),
          notes: 'Invoice Generated via Inbox UI'
        })
      });

      const orderId = orderRes?.id || '550e8400-e29b-41d4-a716-446655440020';

      // Create gateway payment link
      const payRes = await apiCall('/payments/links', {
        method: 'POST',
        body: JSON.stringify({
          order_id: orderId,
          method: paymentMethod.toLowerCase(),
          amount: paymentAmount,
          customer_phone: paymentPhone,
          bank_code: paymentBank
        })
      });

      currentRef = payRes?.external_ref || currentRef;
      const payUrl = payRes?.external_url || `https://pay.vesselcrm.com/${currentRef}`;

      // Send payment link payload message
      await apiCall(`/threads/${activeThreadId}/messages/payment-link`, {
        method: 'POST',
        body: JSON.stringify({
          amount: paymentAmount,
          ref: currentRef
        })
      });

      fetchMessages(activeThreadId);
    } catch (e) {
      // Offline fallback
      messages.push({
        id: Date.now().toString(),
        sender: 'agent',
        text: `💳 Link de Pago Generado ($${paymentAmount.toFixed(2)}): https://pay.vessel.com/c2p/${currentRef}\nMétodo: Pago Móvil C2P / Banco: ${paymentBank} / Telf: ${paymentPhone}`,
        time: getCurrentTime(),
        isPaymentLink: true,
        amount: paymentAmount,
        ref: currentRef
      });
    }

    isPaymentModalOpen = false;
  }

  // Trigger success alert manually
  /**
   * @param {string} msg
   */
  function triggerSuccessAlert(msg) {
    isGreenAlertVisible = true;
    setTimeout(() => {
      isGreenAlertVisible = false;
    }, 8000);
  }

  // Simulate payment webhook receipt
  async function simulateWebhookPayment() {
    if (!currentRef) {
      currentRef = latestRef;
      paymentAmount = 45.00;
    }

    try {
      await apiCall('/payments/simulate/webhook', {
        method: 'POST',
        body: JSON.stringify({
          txn_id: currentRef,
          method: 'c2p',
          amount: paymentAmount,
          status: 'confirmed'
        })
      });
      // Backend will push websocket "payment:confirmed" to alert client, so we do not trigger locally.
    } catch (e) {
      // Fallback
      triggerSuccessAlert(`Pago Móvil Recibido: $${paymentAmount.toFixed(2)} (Ref: ${currentRef})`);
      
      // Update active thread state to closed
      const active = threads.find(t => t.id === activeThreadId);
      if (active) {
        active.status = 'closed';
        active.lastMessage = `Confirmed payment of $${paymentAmount.toFixed(2)}`;
      }
      
      // Add success system message to chat
      messages.push({
        id: Date.now().toString(),
        sender: 'system',
        text: `✅ Pago Móvil VALIDADO - Referencia: ${currentRef} - Estado: Venta Cerrada ($${paymentAmount.toFixed(2)}). Despacho ordenado.`,
        time: getCurrentTime()
      });
      
      cart = [];
      paymentLinkGenerated = false;
    }
  }

  // Handle sending a new message
  async function handleSendMessage() {
    if (!newMessage.trim() || !activeThreadId) return;
    
    const body = newMessage;
    newMessage = '';

    try {
      await apiCall(`/threads/${activeThreadId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body })
      });
      fetchMessages(activeThreadId);
    } catch (e) {
      // Fallback
      messages.push({
        id: Date.now().toString(),
        sender: 'agent',
        text: body,
        time: getCurrentTime(),
        read: false
      });
      
      // Auto-reply simulation
      setTimeout(() => {
        const active = threads.find(t => t.id === activeThreadId);
        if (active && active.status === 'active') {
          messages.push({
            id: Date.now().toString(),
            sender: 'customer',
            text: `Muchas gracias. ¿Si genero el Pago Móvil me despachan hoy mismo?`,
            time: getCurrentTime()
          });
        }
      }, 2000);
    }
  }

  function getCurrentTime() {
    const now = new Date();
    return now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
  }

  // Handle incoming WebSocket events
  /**
   * @param {any} wsMsg
   */
  function handleWebSocketEvent(wsMsg) {
    console.log('WS Event Received:', wsMsg);
    if (!wsMsg || !wsMsg.event) return;

    switch (wsMsg.event) {
      case 'message:new':
        if (wsMsg.payload && wsMsg.payload.thread_id === activeThreadId) {
          const normalized = normalizeMessage(wsMsg.payload);
          // Verify if message isn't already appended to prevent duplicates
          if (!messages.some(m => m.id === normalized.id)) {
            messages = [...messages, normalized];
          }
        }
        fetchThreads();
        break;

      case 'payment:confirmed':
        if (wsMsg.payload) {
          paymentAmount = wsMsg.payload.amount || 0;
          currentRef = wsMsg.payload.txn_id || 'WS_PAY';
          
          triggerSuccessAlert(`Pago Móvil Recibido: $${paymentAmount.toFixed(2)} (Ref: ${currentRef})`);
          
          if (activeThreadId) {
            messages.push({
              id: Date.now().toString(),
              sender: 'system',
              text: `✅ Pago Móvil CONFIRMADO vía Webhook - Monto: $${paymentAmount.toFixed(2)} - Ref: ${currentRef}. Despacho ordenado.`,
              time: getCurrentTime()
            });
          }
          cart = [];
          paymentLinkGenerated = false;
          fetchThreads();
        }
        break;

      case 'thread:assigned':
        fetchThreads();
        break;

      case 'stock:updated':
        if (wsMsg.payload) {
          const prodId = wsMsg.payload.product_id;
          const newStock = wsMsg.payload.new_stock;
          catalogProducts = catalogProducts.map(p => p.id === prodId ? { ...p, stock: newStock } : p);
        }
        break;
        
      case 'erp:sync_complete':
        fetchThreads();
        fetchCatalog();
        break;
    }
  }

  // Mount logic: WebSocket listener
  onMount(() => {
    /** @type {WebSocket} */
    let ws;
    const auth = localStorage.getItem('vessel_auth');
    if (auth) {
      try {
        const data = JSON.parse(auth);
        ws = new WebSocket(`${import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws'}?token=${data.token}`);
        
        ws.onopen = () => console.log('WebSocket Active for Agent context');
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            handleWebSocketEvent(data);
          } catch (e) {
            console.error('Error parsing WS message:', e);
          }
        };
        ws.onerror = (err) => console.warn('WebSocket connection errored, operating in standard polling fallback:', err);
      } catch (e) {
        console.warn('Failed to parse auth token for WebSocket setup:', e);
      }
    }

    // Setup initial data load
    fetchCatalog();

    return () => {
      if (ws) ws.close();
    };
  });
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
        <div 
          class="thread-item {thread.id === activeThreadId ? 'selected' : ''}"
          onclick={() => selectThread(thread.id)}
          onkeydown={(e) => e.key === 'Enter' && selectThread(thread.id)}
          role="button"
          tabindex="0"
        >
          <div class="thread-item-header">
            <span class="thread-name">{thread.name}</span>
            <span class="thread-time font-data-mono">{thread.time}</span>
          </div>
          <p class="thread-msg">{thread.lastMessage}</p>
          <div class="thread-tags">
            <span class="tag-channel">WhatsApp</span>
            {#if thread.priority}
              <span class="tag-priority {thread.priority.toLowerCase().includes('high') ? 'high' : 'medium'}">{thread.priority}</span>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </section>

  <!-- COLUMN 2: ACTIVE CHAT (FLUID) -->
  <section class="chat-column">
    {#if activeThreadId && activeThread}
      <!-- Active Chat Header -->
      <header class="chat-header">
        <div class="chat-header-info">
          <div class="avatar-fallback">
            {activeThread ? activeThread.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'CM'}
          </div>
          <div>
            <h3 class="chat-title">{activeThread ? activeThread.name : 'Select a Chat'}</h3>
            <div class="chat-subtitle">
              <span class="online-indicator"></span>
              <span>Online</span>
            </div>
          </div>
        </div>
        <div class="chat-actions" style="position: relative;">
          <button class="icon-btn" title="Call"><span class="material-symbols-outlined">call</span></button>
          <button class="icon-btn" title="Simulate payment from customer webhook" onclick={simulateWebhookPayment}>
            <span class="material-symbols-outlined" style="color: var(--action-green); font-weight: bold;">account_balance_wallet</span>
          </button>
          <button class="icon-btn" title="Options" onclick={() => showOptionsDropdown = !showOptionsDropdown}>
            <span class="material-symbols-outlined">more_vert</span>
          </button>

          {#if showOptionsDropdown && activeThread}
            <div class="options-dropdown">
              <div class="dropdown-section">
                <span class="section-label">Prioridad</span>
                <button class="dropdown-item" onclick={() => changePriority('high')}>
                  <span class="material-symbols-outlined text-warning">priority_high</span> Alta
                </button>
                <button class="dropdown-item" onclick={() => changePriority('medium')}>
                  <span class="material-symbols-outlined text-muted">horizontal_rule</span> Media
                </button>
                <button class="dropdown-item" onclick={() => changePriority('low')}>
                  <span class="material-symbols-outlined text-success">keyboard_arrow_down</span> Baja
                </button>
              </div>
              
              <div class="dropdown-divider"></div>
              
              <div class="dropdown-section">
                <span class="section-label">Estado</span>
                <button class="dropdown-item" onclick={() => changeStatus('active')}>
                  <span class="material-symbols-outlined">chat_bubble</span> Activo
                </button>
                <button class="dropdown-item" onclick={() => changeStatus('pending')}>
                  <span class="material-symbols-outlined">schedule</span> Pendiente
                </button>
                <button class="dropdown-item" onclick={() => changeStatus('closed')}>
                  <span class="material-symbols-outlined">check_circle</span> Cerrado
                </button>
              </div>

              {#if user}
                <div class="dropdown-divider"></div>
                <div class="dropdown-section">
                  <span class="section-label">Asignación</span>
                  <button class="dropdown-item" onclick={assignToMe}>
                    <span class="material-symbols-outlined">person</span> Asignar a mí
                  </button>
                </div>
              {/if}
            </div>
          {/if}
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
    {:else}
      <div class="chat-empty-state">
        <span class="material-symbols-outlined empty-icon">forum</span>
        <h3>Bandeja de Entrada de Vessel</h3>
        <p>Selecciona una conversación de la bandeja de entrada para comenzar a interactuar con el cliente, enviar carruseles de productos o generar enlaces de pago.</p>
      </div>
    {/if}
  </section>

  <!-- COLUMN 3: CONTEXTUAL SIDEBAR (360px) -->
  <section class="context-column">
    {#if activeThreadId && activeThread}
      <!-- Customer Profile -->
      <div class="sidebar-widget profile-widget">
        <h4 class="widget-title">Customer Profile</h4>
        <div class="profile-summary">
          <div class="profile-avatar">
            {activeThread ? activeThread.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'CM'}
          </div>
          <div>
            <h3 class="profile-name">{activeThread ? activeThread.name : 'Select Customer'}</h3>
            <p class="profile-phone">{activeThread ? activeThread.phone : ''}</p>
          </div>
        </div>
        <div class="profile-tags">
          {#if activeThread && activeThread.tags}
            {#each activeThread.tags as tag}
              <span class="badge-tag">{tag}</span>
            {/each}
          {/if}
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
    {:else}
      <div class="sidebar-empty-state">
        <span class="material-symbols-outlined empty-sidebar-icon">quick_reference_all</span>
        <h4>Detalles del Cliente</h4>
        <p>Selecciona un chat de la bandeja para ver el perfil del cliente, su historial de compras, y crear su orden actual.</p>
      </div>
    {/if}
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
                <option value="0102">0102 - BANCO DE VENEZUELA</option>
                <option value="0108">0108 - PROVINCIAL</option>
                <option value="0134">0134 - BANESCO</option>
                <option value="0172">0172 - BANCAMIGA</option>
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

  /* Options Dropdown */
  .options-dropdown {
    position: absolute;
    top: 40px;
    right: 0;
    width: 180px;
    background-color: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    z-index: 100;
    padding: 8px 0;
    display: flex;
    flex-direction: column;
  }
  .dropdown-section {
    display: flex;
    flex-direction: column;
    padding: 4px 0;
  }
  .section-label {
    font-size: 9px;
    font-weight: 700;
    color: var(--on-surface-variant);
    padding: 4px 12px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .options-dropdown .dropdown-item {
    border: none;
    background: none;
    padding: 8px 12px;
    font-size: 12px;
    text-align: left;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    color: var(--on-surface);
    transition: background-color 0.2s;
    width: 100%;
  }
  .options-dropdown .dropdown-item:hover {
    background-color: var(--vessel-light);
  }
  .options-dropdown .dropdown-divider {
    height: 1px;
    background-color: var(--border-subtle);
    margin: 4px 0;
  }
  .text-warning {
    color: var(--status-warning) !important;
  }
  .text-success {
    color: var(--status-success) !important;
  }
  .text-muted {
    color: var(--on-surface-variant) !important;
  }

  /* Empty States */
  .chat-empty-state {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px;
    background-color: var(--surface-container-lowest);
    color: var(--on-surface-variant);
    text-align: center;
    height: 100%;
  }
  .chat-empty-state .empty-icon {
    font-size: 64px;
    color: var(--secondary-container);
    margin-bottom: 16px;
    opacity: 0.8;
  }
  .chat-empty-state h3 {
    font-size: 18px;
    font-weight: 700;
    color: var(--vessel-navy);
    margin-bottom: 8px;
  }
  .chat-empty-state p {
    font-size: 13px;
    max-width: 420px;
    line-height: 1.5;
    color: var(--on-surface-variant);
  }

  .sidebar-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 24px;
    color: var(--on-surface-variant);
    text-align: center;
    height: 100%;
  }
  .sidebar-empty-state .empty-sidebar-icon {
    font-size: 48px;
    color: var(--outline-variant);
    margin-bottom: 16px;
  }
  .sidebar-empty-state h4 {
    font-size: 14px;
    font-weight: 700;
    color: var(--vessel-navy);
    margin-bottom: 8px;
  }
  .sidebar-empty-state p {
    font-size: 12px;
    line-height: 1.5;
    color: var(--on-surface-variant);
  }
</style>
