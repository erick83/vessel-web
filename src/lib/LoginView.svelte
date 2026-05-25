<script>
  /**
   * @typedef {Object} LoginProps
   * @property {(auth: import('../types').AuthData) => void} onLogin
   */

  /** @type {LoginProps} */
  let { onLogin } = $props();

  /** @type {string} */
  let email = $state('');
  /** @type {string} */
  let password = $state('');
  /** @type {string} */
  let errorMsg = $state('');
  /** @type {boolean} */
  let isSubmitting = $state(false);
  /** @type {boolean} */
  let showPassword = $state(false);

  /** @type {import('../types').DemoAccount[]} */
  const demoAccounts = [
    { label: 'Agent', email: 'pedro@demo.com', password: 'demo123', role: 'agent', name: 'Pedro Ramirez' },
    { label: 'Admin', email: 'maria@demo.com', password: 'demo123', role: 'admin', name: 'Maria Delgado' },
    { label: 'Owner', email: 'carlos@demo.com', password: 'demo123', role: 'owner', name: 'Carlos Mendoza' },
    { label: 'SysAdmin', email: 'admin@vesselcrm.com', password: 'changeme123', role: 'system_admin', name: 'System Administrator' },
    { label: 'Operator', email: 'operator@vesselcrm.com', password: 'demo123', role: 'platform_operator', name: 'Operator Central' }
  ];

  /**
   * Auto-fill form from helper
   * @param {import('../types').DemoAccount} account
   */
  function selectDemoAccount(account) {
    email = account.email;
    password = account.password;
    errorMsg = '';
  }

  /** @type {string} */
  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1';

  /**
   * @param {string} role
   * @returns {string}
   */
  function getLoginEndpoint(role) {
    const adminRoles = ['system_admin', 'platform_operator'];
    return adminRoles.includes(role) ? `${API_BASE}/admin/login` : `${API_BASE}/auth/login`;
  }

  /**
   * Handle Form Submission
   * @param {SubmitEvent} e
   */
  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) {
      errorMsg = 'Email and password are required';
      return;
    }

    isSubmitting = true;
    errorMsg = '';

    try {
      // Use /admin/login for system_admin/platform_operator, /auth/login for others
      const found = demoAccounts.find(acc => acc.email.toLowerCase() === email.toLowerCase());
      const loginUrl = found ? getLoginEndpoint(found.role) : `${API_BASE}/auth/login`;

      const response = await fetch(loginUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.error?.message || `Login failed (${response.status})`);
      }

      const authData = await response.json();

      if (!authData.token || !authData.user) {
        throw new Error('Invalid response from server');
      }

      localStorage.setItem('vessel_auth', JSON.stringify(authData));
      onLogin(authData);
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Network error, please try again';
      isSubmitting = false;
    }
  }
</script>

<div class="login-container">
  <div class="login-card">
    <div class="login-header">
      <div class="brand-logo">
        <span class="material-symbols-outlined logo-icon">blur_on</span>
      </div>
      <h2>Welcome to Vessel CRM</h2>
      <p class="subtitle">Multi-agent WhatsApp CRM & ERP Synchronization</p>
    </div>

    {#if errorMsg}
      <div class="error-banner">
        <span class="material-symbols-outlined text-[18px]">error</span>
        <span>{errorMsg}</span>
      </div>
    {/if}

    <form class="login-form" onsubmit={handleSubmit}>
      <div class="form-group">
        <label for="email" class="form-label">Email Address</label>
        <div class="input-wrapper">
          <span class="material-symbols-outlined input-icon">mail</span>
          <input
            type="email"
            id="email"
            class="form-input"
            placeholder="name@company.com"
            bind:value={email}
            required
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div class="form-group">
        <label for="password" class="form-label">Password</label>
        <div class="input-wrapper">
          <span class="material-symbols-outlined input-icon">lock</span>
          <input
            type={showPassword ? 'text' : 'password'}
            id="password"
            class="form-input"
            placeholder="••••••••"
            bind:value={password}
            required
            disabled={isSubmitting}
          />
          <button
            type="button"
            class="visibility-btn"
            onclick={() => showPassword = !showPassword}
            tabindex="-1"
          >
            <span class="material-symbols-outlined text-[18px]">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        </div>
      </div>

      <button type="submit" class="btn btn-primary w-full submit-btn" disabled={isSubmitting}>
        {#if isSubmitting}
          <span class="material-symbols-outlined animate-spin text-[18px]">sync</span>
          <span>Signing In...</span>
        {:else}
          <span>Sign In</span>
          <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
        {/if}
      </button>
    </form>

    <div class="demo-divider">
      <span>or use demo credentials</span>
    </div>

    <div class="demo-accounts-grid">
      {#each demoAccounts as acc}
        <button
          type="button"
          class="demo-chip {email === acc.email ? 'active' : ''}"
          onclick={() => selectDemoAccount(acc)}
          disabled={isSubmitting}
        >
          <span class="chip-role">{acc.label}</span>
          <span class="chip-email">{acc.email}</span>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .login-container {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    width: 100vw;
    background: radial-gradient(circle at 10% 20%, rgba(240, 243, 250, 0.9) 0%, rgba(225, 230, 245, 0.9) 90%);
    padding: 24px;
    overflow-y: auto;
  }

  .login-card {
    background: #ffffff;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 40px;
    width: 100%;
    max-width: 480px;
    box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.08);
    display: flex;
    flex-direction: column;
    gap: 24px;
    animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }

  @keyframes fadeIn {
    from {
      transform: translateY(10px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }

  .login-header {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .brand-logo {
    width: 48px;
    height: 48px;
    background-color: var(--primary-container);
    border-radius: var(--radius-lg);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    margin-bottom: 8px;
    box-shadow: 0 4px 10px rgba(19, 27, 46, 0.15);
  }

  .logo-icon {
    font-size: 28px;
  }

  .login-header h2 {
    font-size: 22px;
    font-weight: 700;
    color: var(--vessel-navy);
  }

  .subtitle {
    font-size: 13px;
    color: var(--on-surface-variant);
  }

  .error-banner {
    display: flex;
    align-items: center;
    gap: 10px;
    background-color: var(--error-bg);
    color: var(--status-error);
    padding: 12px 16px;
    border-radius: var(--radius-md);
    font-size: 13px;
    font-weight: 500;
    border: 1px solid rgba(239, 68, 68, 0.15);
  }

  .login-form {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .input-wrapper {
    position: relative;
    width: 100%;
  }

  .input-icon {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--outline);
    font-size: 20px;
    pointer-events: none;
  }

  .form-input {
    width: 100%;
    padding: 12px 16px 12px 42px;
    border: 1px solid var(--border-subtle);
    background-color: var(--vessel-light);
    border-radius: var(--radius-md);
    font-size: 14px;
    outline: none;
    transition: all 0.2s;
  }

  .form-input:focus {
    border-color: var(--secondary);
    background-color: white;
    box-shadow: 0 0 0 3px rgba(0, 81, 213, 0.1);
  }

  .visibility-btn {
    position: absolute;
    right: 14px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    cursor: pointer;
    color: var(--outline);
    display: flex;
    align-items: center;
  }

  .visibility-btn:hover {
    color: var(--on-surface);
  }

  .submit-btn {
    padding: 12px 20px;
    font-size: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 8px;
  }

  .animate-spin {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .demo-divider {
    position: relative;
    text-align: center;
    margin: 8px 0;
  }

  .demo-divider::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: 100%;
    height: 1px;
    background-color: var(--border-subtle);
    z-index: 1;
  }

  .demo-divider span {
    position: relative;
    background-color: white;
    padding: 0 12px;
    font-size: 11px;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--outline);
    z-index: 2;
  }

  .demo-accounts-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .demo-accounts-grid button:nth-child(5) {
    grid-column: span 2;
  }

  .demo-chip {
    background: var(--vessel-light);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    padding: 8px 12px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    cursor: pointer;
    transition: all 0.2s;
    text-align: left;
  }

  .demo-chip:hover {
    border-color: var(--secondary);
    background-color: var(--surface-container-low);
  }

  .demo-chip.active {
    border-color: var(--secondary);
    background-color: rgba(0, 81, 213, 0.05);
  }

  .chip-role {
    font-size: 11px;
    font-weight: 700;
    color: var(--secondary);
    text-transform: uppercase;
  }

  .chip-email {
    font-size: 11px;
    color: var(--on-surface-variant);
  }
</style>
