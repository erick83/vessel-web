import type { Customer } from './customer';
import type { Product } from './product';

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
