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

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category?: string;
  sku: string;
  image: string;
}

export interface Customer {
  id: string;
  full_name: string;
  phone: string;
}

export interface Thread {
  id: string;
  customer: Customer;
  last_message?: { body: string; created_at: string } | null;
  unread_count?: number;
  priority?: 'high' | 'medium' | 'low' | '' | string;
  status: 'active' | 'pending' | 'closed';
  tags?: string[];
}

export interface Message {
  id: string;
  sender_type: 'customer' | 'agent' | 'system';
  body: string;
  created_at: string;
  is_carousel?: boolean;
  products?: Product[];
  is_payment_link?: boolean;
  amount?: number;
  ref?: string;
}
