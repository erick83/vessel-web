import { redirect } from '@sveltejs/kit';
import { browser } from '$app/environment';
import { getStoredSession } from '$lib/auth.svelte';

export const ssr = false;

export function load({ url }) {
	if (!browser) return {};

	const session = getStoredSession();
	if (!session) {
		throw redirect(307, '/login');
	}

	const role = session.user.role;
	const pathname = url.pathname;

	if (role === 'platform_operator' && pathname !== '/admin') {
		throw redirect(307, '/admin');
	}

	if (role !== 'platform_operator' && role !== 'system_admin' && pathname === '/admin') {
		throw redirect(307, '/inbox');
	}

	return {};
}
