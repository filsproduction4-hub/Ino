/**
 * Security Rules Unit Tests — Boutique Ino (Dirty Dozen Adversarial Suite)
 * Run with @firebase/rules-unit-testing against Firestore Emulator if configured.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    id: 1,
    name: 'Ghost Field Injection on User Create',
    path: '/users/user_a',
    operation: 'create',
    auth: { uid: 'user_a', email: 'client@example.com', email_verified: true },
    payload: {
      uid: 'user_a',
      displayName: 'Awa',
      email: 'client@example.com',
      favorites: [],
      addresses: [],
      status: 'active',
      isAdmin: true
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof',
    path: '/products/wig_1',
    operation: 'update',
    auth: { uid: 'attacker', email: 'tanetyf@gmail.com', email_verified: false },
    payload: { priceFcfa: 1 },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Cross-User Profile Read',
    path: '/users/user_a',
    operation: 'get',
    auth: { uid: 'user_b', email: 'other@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Orders Collection Scrape',
    path: '/orders',
    operation: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Fake Order Status on Checkout',
    path: '/orders/ord_fraud_1',
    operation: 'create',
    auth: null,
    payload: {
      orderNumber: 'INO-20261208-9999',
      customerName: 'Fraude',
      customerPhone: '+237600000000',
      city: 'Douala',
      address: 'Akwa',
      deliveryMode: 'Livraison à domicile',
      paymentMethod: 'Paiement à la livraison',
      paymentStatus: 'Payé',
      status: 'Livrée',
      items: [{ productId: 'wig_1', name: 'Test', quantity: 1, priceFcfa: 50000 }],
      subtotalFcfa: 50000,
      deliveryFeeFcfa: 2000,
      discountFcfa: 0,
      totalAmountFcfa: 52000
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Orphan Order Without Tracking Sync',
    path: '/orders/ord_orphan_1',
    operation: 'create',
    auth: null,
    payload: {
      orderNumber: 'INO-20261208-8888',
      status: 'Commande reçue',
      paymentStatus: 'En attente'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Self-Published Review Bypass',
    path: '/reviews/rev_bypass',
    operation: 'create',
    auth: { uid: 'user_a', email: 'client@example.com', email_verified: true },
    payload: {
      productId: 'wig_1',
      authorUid: 'user_a',
      authorName: 'Awa',
      rating: 5,
      comment: 'Superbe perruque!',
      status: 'approved'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Review Author Spoofing',
    path: '/reviews/rev_spoof',
    operation: 'create',
    auth: { uid: 'user_a', email: 'client@example.com', email_verified: true },
    payload: {
      productId: 'wig_1',
      authorUid: 'user_b',
      authorName: 'Autre',
      rating: 1,
      comment: 'Faux avis',
      status: 'pending'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'Oversized ID Poisoning',
    path: `/contactMessages/${'x'.repeat(200)}`,
    operation: 'create',
    auth: null,
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Promo Code Hijack',
    path: '/promos/FREE100',
    operation: 'create',
    auth: { uid: 'user_a', email: 'client@example.com', email_verified: true },
    payload: {
      code: 'FREE100',
      discountType: 'percent',
      value: 100,
      minOrderFcfa: 0,
      active: true
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Contact Message PII Leak',
    path: '/contactMessages',
    operation: 'list',
    auth: { uid: 'user_a', email: 'client@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Client Timestamp Forgery',
    path: '/reviews/rev_time',
    operation: 'create',
    auth: { uid: 'user_a', email: 'client@example.com', email_verified: true },
    payload: {
      productId: 'wig_1',
      authorUid: 'user_a',
      authorName: 'Awa',
      rating: 5,
      comment: 'Backdated review',
      status: 'pending',
      createdAt: '2020-01-01T00:00:00Z'
    },
    expected: 'PERMISSION_DENIED'
  }
];
