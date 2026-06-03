<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import Sidebar from '$lib/Sidebar.svelte';
	import { auth } from '$lib/auth.svelte';
	import { appState } from '$lib/app.svelte';
	import '../app.css';

	let { children } = $props();

	let topSearch = $state<string>('');
	let showProfileDropdown = $state<boolean>(false);

	$effect(() => {
		if (auth.currentUser && !auth.wsConnected) {
			const session = localStorage.getItem('vessel_auth');
			if (session) {
				try {
					const data = JSON.parse(session);
					auth.restoreSession();
				} catch (_) { /* noop */ }
			}
		}

		return () => {
			// cleanup handled by signOut
		};
	});

	onMount(() => {
		auth.restoreSession();
		return () => {
			auth.cleanup();
		};
	});

	function handleSignOut() {
		auth.signOut();
		showProfileDropdown = false;
		goto('/login');
	}
</script>

<div class="app-layout">
	<Sidebar currentPath={$page.url.pathname} currentUser={auth.currentUser} onSignOut={handleSignOut} />

	<main class="main-shell">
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

				{#if auth.currentUser && auth.currentUser.role === 'system_admin'}
					<div class="tenant-context-container">
						<span class="material-symbols-outlined text-[16px] text-secondary">corporate_fare</span>
						<span class="tenant-ctx-label font-bold text-[12px]">Tenant Context:</span>
						<select bind:value={appState.activeTenantId} class="tenant-ctx-select">
							{#each appState.systemTenants as t}
								<option value={t.id}>{t.name}</option>
							{/each}
						</select>
					</div>
				{/if}

				{#if auth.currentUser && auth.currentUser.role !== 'system_admin' && auth.currentUser.role !== 'platform_operator'}
					<div class="tenant-badge font-bold">
						<span class="material-symbols-outlined text-[14px]">domain</span>
						<span>Demo Tenant</span>
					</div>
				{/if}

				{#if auth.wsConnected}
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

				{#if auth.currentUser && auth.currentUser.role !== 'platform_operator'}
					<button class="btn btn-primary btn-header-create" onclick={() => goto('/orders')}>
						<span class="material-symbols-outlined text-[16px]">add_shopping_cart</span>
						Create Order
					</button>
				{/if}

				<div class="h-divider"></div>

				<div class="profile-dropdown-wrapper">
					<button class="user-profile-btn" onclick={() => showProfileDropdown = !showProfileDropdown}>
						{#if auth.currentUser}
							<div class="avatar-fallback">
								{auth.currentUser.full_name ? auth.currentUser.full_name[0].toUpperCase() : 'U'}
							</div>
						{:else}
							<img
								src="https://lh3.googleusercontent.com/aida-public/AB6AXuA_nP4w_-6rLhOCn-laB06wufxDtzIesyvK7wbYd9XBleFfCiicq8Ra4ZzK8rDSf4Dd_2aNtwaS41nBeaG3M66CQLpibo8PyZFsnUJNrfQIQEc9Oos2lxbCncKAD_wNR2p9BQNzUW3vbwHx9Sidxw52D3Ge2cSE5F022QzY8ydyCZwRXcxmJEWai5VVLRMAJ2Nle5lGGZCL7iN32R6vvvWf-0rVEkWxixwZmf17Wyw-qnD02ikfGVLGN7Zk4TJYS7pldviyr23d7ko"
								alt="Profile Avatar"
								class="avatar"
							/>
						{/if}
					</button>

					{#if showProfileDropdown && auth.currentUser}
						<div class="profile-menu-dropdown">
							<div class="dropdown-header">
								<p class="dropdown-name font-bold">{auth.currentUser.full_name}</p>
								<p class="dropdown-email">{auth.currentUser.email}</p>
								<p class="dropdown-role-badge">{auth.currentUser.role.replace('_', ' ')}</p>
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

		{@render children()}
	</main>
</div>

<style>
	.flex-align-center {
		display: flex;
		align-items: center;
	}
	.gap-4 { gap: 16px; }
	.gap-6 { gap: 24px; }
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
