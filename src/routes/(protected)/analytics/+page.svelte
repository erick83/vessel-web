<script lang="ts">
	import AnalyticsView from '$lib/AnalyticsView.svelte';
	import { auth } from '$lib/auth.svelte';
	import { appState } from '$lib/app.svelte';
</script>

<AnalyticsView currentUser={auth.currentUser} activeTenantId={appState.activeTenantId} />
