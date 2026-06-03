import { browser } from '$app/environment';
import type { User, AuthData } from '$models/user';

let currentUser = $state<User | null>(null);
let wsConnected = $state<boolean>(false);
let ws: WebSocket | null = null;
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

function connectWebSocket(token: string) {
	if (!browser) return;

	if (ws) {
		try { ws.close(); } catch (_) { /* noop */ }
	}

	const wsBaseUrl = import.meta.env.VITE_WS_URL;
	if (!wsBaseUrl) {
		wsConnected = false;
		return;
	}

	const wsUrl = `${wsBaseUrl}?token=${token}`;
	ws = new WebSocket(wsUrl);

	ws.onopen = () => {
		wsConnected = true;
		if (reconnectTimeout) {
			clearTimeout(reconnectTimeout);
			reconnectTimeout = null;
		}
	};

	ws.onmessage = (event) => {
		try {
			const data = JSON.parse(event.data);
			const wsEvent = new CustomEvent('vessel-ws', { detail: data });
			window.dispatchEvent(wsEvent);
		} catch (_) { /* noop */ }
	};

	ws.onerror = () => {
		wsConnected = false;
	};

	ws.onclose = () => {
		wsConnected = false;
		if (currentUser) {
			if (reconnectTimeout) clearTimeout(reconnectTimeout);
			reconnectTimeout = setTimeout(() => {
				const auth = localStorage.getItem('vessel_auth');
				if (auth) {
					try {
						const data = JSON.parse(auth) as AuthData;
						connectWebSocket(data.token);
					} catch (_) { /* noop */ }
				}
			}, 5000);
		}
	};
}

export function getStoredSession(): AuthData | null {
	if (!browser) return null;
	const raw = localStorage.getItem('vessel_auth');
	if (!raw) return null;
	try {
		return JSON.parse(raw) as AuthData;
	} catch {
		localStorage.removeItem('vessel_auth');
		return null;
	}
}

export function login(authData: AuthData) {
	localStorage.setItem('vessel_auth', JSON.stringify(authData));
	currentUser = authData.user;
	connectWebSocket(authData.token);
}

export function signOut() {
	localStorage.removeItem('vessel_auth');
	if (reconnectTimeout) clearTimeout(reconnectTimeout);
	if (ws) {
		ws.close();
		ws = null;
	}
	wsConnected = false;
	currentUser = null;
}

export function restoreSession() {
	if (!browser) return;
	const data = getStoredSession();
	if (data) {
		currentUser = data.user;
		connectWebSocket(data.token);
	}
}

export function cleanup() {
	if (reconnectTimeout) clearTimeout(reconnectTimeout);
	if (ws) {
		ws.close();
		ws = null;
	}
	wsConnected = false;
}

export const auth = {
	get currentUser() { return currentUser; },
	get wsConnected() { return wsConnected; },
	login,
	signOut,
	restoreSession,
	cleanup
};
