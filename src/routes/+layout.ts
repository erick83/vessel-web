import { redirect } from '@sveltejs/kit';
import { browser } from '$app/environment';
import { getStoredSession } from '$lib/auth.svelte';

export const ssr = false;
export const prerender = false;

export function load({ url }) {
	if (!browser) return {};

	const pathname = url.pathname;

	if (pathname === '/') {
		const session = getStoredSession();
		if (session) {
			const home = session.user.role === 'platform_operator' ? '/admin' : '/inbox';
			throw redirect(307, home);
		}
		throw redirect(307, '/login');
	}

	return {};
}
