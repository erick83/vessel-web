export interface User {
  id: string;
  tenant_id: string | null;
  full_name: string;
  email: string;
  role: 'owner' | 'admin' | 'agent' | 'system_admin' | 'platform_operator';
  avatar_url: string | null;
  is_online: boolean;
  max_capacity?: number;
}

export interface AuthData {
  token: string;
  refresh_token: string;
  user: User;
}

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

export interface DemoAccount {
  label: string;
  email: string;
  password: string;
  role: 'owner' | 'admin' | 'agent' | 'system_admin' | 'platform_operator';
  name: string;
}
