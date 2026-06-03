<script lang="ts">
	import SettingsView from '$lib/SettingsView.svelte';
	import { auth } from '$lib/auth.svelte';
</script>

<SettingsView currentUser={auth.currentUser} />
