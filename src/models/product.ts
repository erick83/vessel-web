export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category?: string;
  sku: string;
  image: string;
}
