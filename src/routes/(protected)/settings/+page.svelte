<script lang="ts">
	import SettingsView from '$lib/SettingsView.svelte';
	import { auth } from '$lib/auth.svelte';
	import { appState } from '$lib/app.svelte';
</script>

<SettingsView currentUser={auth.currentUser} activeTenantId={appState.activeTenantId} />
