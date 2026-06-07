<script lang="ts">
	import OrdersView from '$lib/OrdersView.svelte';
	import { auth } from '$lib/auth.svelte';
	import { appState } from '$lib/app.svelte';
</script>

<OrdersView currentUser={auth.currentUser} activeTenantId={appState.activeTenantId} />
