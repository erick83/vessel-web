<script lang="ts">
	import InboxView from '$lib/InboxView.svelte';
	import { auth } from '$lib/auth.svelte';
	import { appState } from '$lib/app.svelte';
</script>

<InboxView currentUser={auth.currentUser} activeTenantId={appState.activeTenantId} />
