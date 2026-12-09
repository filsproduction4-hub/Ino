export const WIG_CATEGORIES = [
  'Perruques naturelles',
  'Perruques synthétiques',
  'Lace frontal',
  'Lace closure',
  'Perruques bob',
  'Perruques longues',
  'Perruques courtes',
  'Perruques bouclées',
  'Perruques lisses',
  'Perruques colorées',
] as const;

export type WigCategory = (typeof WIG_CATEGORIES)[number];

export const ORDER_STATUSES = [
  'Commande reçue',
  'Commande confirmée',
  'En préparation',
  'Expédiée',
  'En cours de livraison',
  'Livrée',
  'Annulée',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = [
  'Paiement à la livraison',
  'MTN Mobile Money',
  'Airtel Money',
  'Carte bancaire',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type PaymentStatus = 'En attente' | 'Payé' | 'Échoué';
export type DeliveryMode = 'Livraison à domicile' | 'Retrait en boutique';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceFcfa: number;
  promoPriceFcfa?: number | null;
  category: WigCategory;
  length: string;
  color: string;
  hairType: string;
  stock: number;
  active: boolean;
  featured: boolean;
  isNew: boolean;
  salesCount: number;
  images: string[];
  characteristics: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedAddress {
  id: string;
  label: string;
  city: string;
  address: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  defaultCity?: string;
  defaultAddress?: string;
  addresses: SavedAddress[];
  favorites: string[];
  status: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  priceFcfa: number;
  image: string;
  length: string;
  color: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  priceFcfa: number;
  image?: string;
  length?: string;
  color?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerUid?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  city: string;
  address: string;
  deliveryMode: DeliveryMode;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: OrderItem[];
  subtotalFcfa: number;
  deliveryFeeFcfa: number;
  discountFcfa: number;
  promoCode?: string | null;
  totalAmountFcfa: number;
  notes?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTracking {
  orderNumber: string;
  orderId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryMode: DeliveryMode;
  city: string;
  totalAmountFcfa: number;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  authorUid: string;
  authorName: string;
  rating: number;
  comment: string;
  photoUrl?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
}

export interface PromoCode {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrderFcfa: number;
  active: boolean;
  createdAt?: unknown;
}

export interface DeliveryZone {
  id: string;
  city: string;
  feeFcfa: number;
  estimatedDays: string;
  active: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt?: unknown;
}

export type PageRoute =
  | 'accueil'
  | 'boutique'
  | 'categories'
  | 'produit'
  | 'nouveautes'
  | 'promotions'
  | 'panier'
  | 'commander'
  | 'connexion'
  | 'inscription'
  | 'mon-compte'
  | 'mes-commandes'
  | 'mes-favoris'
  | 'a-propos'
  | 'contact'
  | 'faq'
  | 'cgv'
  | 'confidentialite'
  | 'admin';
