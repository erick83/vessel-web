<script lang="ts">
	import CatalogView from '$lib/CatalogView.svelte';
	import { auth } from '$lib/auth.svelte';
	import { appState } from '$lib/app.svelte';
</script>

<CatalogView currentUser={auth.currentUser} activeTenantId={appState.activeTenantId} />
