<script lang="ts">
	import LoginView from '$lib/LoginView.svelte';
	import { auth } from '$lib/auth.svelte';
	import { goto } from '$app/navigation';
	import type { AuthData } from '$models/user';

	function handleLogin(authData: AuthData) {
		auth.login(authData);
		const homeView = auth.currentUser?.role === 'platform_operator' ? '/admin' : '/inbox';
		goto(homeView);
	}
</script>

<LoginView onLogin={handleLogin} />
