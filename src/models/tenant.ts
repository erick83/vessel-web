export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended' | 'provisioning';
  plan: 'Starter' | 'Growth' | 'Enterprise';
  created_at: string;
}

export interface AdminLog {
  time: string;
  event: string;
  type: 'system' | 'action' | 'success' | 'warning' | 'error';
}
