let activeTenantId = $state<string>('550e8400-e29b-41d4-a716-446655440000');

export const systemTenants: Array<{ id: string; name: string }> = [
	{ id: '550e8400-e29b-41d4-a716-446655440000', name: 'AutoParts C.A. (Demo Tenant)' },
	{ id: '550e8400-e29b-41d4-a716-446655440001', name: 'Ferreteria Central' },
	{ id: '550e8400-e29b-41d4-a716-446655440002', name: 'Inversiones Tulipán' }
];

export const appState = {
	get activeTenantId() { return activeTenantId; },
	set activeTenantId(value: string) { activeTenantId = value; },
	systemTenants
};
