import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAILS,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  SEED_DELIVERY_ZONES,
  SEED_PRODUCTS,
  SEED_PROMOS,
  SEED_REVIEWS,
} from '../data/seedCatalog';
import {
  CartItem,
  DeliveryZone,
  Order,
  PageRoute,
  Product,
  PromoCode,
  Review,
  SavedAddress,
  UserProfile,
  WigCategory,
} from '../types/store';

interface StoreContextValue {
  // Navigation
  route: PageRoute;
  selectedProductId: string | null;
  selectedCategory: WigCategory | 'Toutes';
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  navigate: (
    nextRoute: PageRoute,
    opts?: { productId?: string; category?: WigCategory | 'Toutes' }
  ) => void;

  // Auth & Profile
  authReady: boolean;
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (patch: {
    displayName?: string;
    phone?: string;
    defaultCity?: string;
    defaultAddress?: string;
    addresses?: SavedAddress[];
  }) => Promise<void>;

  // Catalog & Public Data
  products: Product[];
  loadingCatalog: boolean;
  refreshCatalog: () => Promise<void>;
  deliveryZones: DeliveryZone[];
  promos: PromoCode[];
  approvedReviews: Review[];
  usingSeedFallback: boolean;
  seedFirestoreCatalog: () => Promise<void>;

  // Cart & Promo
  cart: CartItem[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  appliedPromo: PromoCode | null;
  applyPromoCode: (code: string) => { ok: boolean; message: string };
  clearPromoCode: () => void;
  discountAmount: number;

  // Favorites
  favorites: string[];
  toggleFavorite: (productId: string) => Promise<void>;

  // Orders
  userOrders: Order[];
  guestOrders: Order[];
  saveGuestOrderLocal: (order: Order) => void;

  // Toast feedback
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'ino_cart_v1';
const FAVORITES_STORAGE_KEY = 'ino_favorites_v1';
const GUEST_ORDERS_KEY = 'ino_guest_orders_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<PageRoute>('accueil');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<WigCategory | 'Toutes'>('Toutes');
  const [searchQuery, setSearchQuery] = useState('');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>(SEED_DELIVERY_ZONES);
  const [promos, setPromos] = useState<PromoCode[]>(SEED_PROMOS);
  const [approvedReviews, setApprovedReviews] = useState<Review[]>(SEED_REVIEWS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [usingSeedFallback, setUsingSeedFallback] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);

  const [localFavorites, setLocalFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [guestOrders, setGuestOrders] = useState<Order[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_ORDERS_KEY);
      return raw ? (JSON.parse(raw) as Order[]) : [];
    } catch {
      return [];
    }
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(localFavorites));
    } catch {
      // ignore
    }
  }, [localFavorites]);

  const navigate = useCallback(
    (
      nextRoute: PageRoute,
      opts?: { productId?: string; category?: WigCategory | 'Toutes' }
    ) => {
      setRoute(nextRoute);
      if (opts?.productId !== undefined) {
        setSelectedProductId(opts.productId);
      }
      if (opts?.category !== undefined) {
        setSelectedCategory(opts.category);
      } else if (nextRoute === 'boutique' && opts?.category === undefined) {
        // preserve current or leave as is
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  // Load public catalog (one-time bounded reads)
  const refreshCatalog = useCallback(async (adminOverride?: boolean) => {
    setLoadingCatalog(true);
    try {
      const prodQuery = adminOverride
        ? query(collection(db, 'products'), limit(50))
        : query(collection(db, 'products'), where('active', '==', true), limit(50));

      const zoneQuery = adminOverride
        ? query(collection(db, 'deliveryZones'), limit(30))
        : query(collection(db, 'deliveryZones'), where('active', '==', true), limit(30));

      const promoQuery = adminOverride
        ? query(collection(db, 'promos'), limit(20))
        : query(collection(db, 'promos'), where('active', '==', true), limit(20));

      const revQuery = query(
        collection(db, 'reviews'),
        where('status', '==', 'approved'),
        limit(50)
      );

      const [prodSnap, zoneSnap, promoSnap, revSnap] = await Promise.all([
        getDocs(prodQuery),
        getDocs(zoneQuery),
        getDocs(promoQuery),
        getDocs(revQuery),
      ]);

      if (!prodSnap.empty) {
        const fetchedProducts = prodSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        setProducts(fetchedProducts);
        setUsingSeedFallback(false);
      } else {
        setProducts(SEED_PRODUCTS);
        setUsingSeedFallback(true);
      }

      if (!zoneSnap.empty) {
        setDeliveryZones(
          zoneSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DeliveryZone, 'id'>),
          }))
        );
      } else {
        setDeliveryZones(SEED_DELIVERY_ZONES);
      }

      if (!promoSnap.empty) {
        setPromos(
          promoSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PromoCode, 'id'>),
          }))
        );
      } else {
        setPromos(SEED_PROMOS);
      }

      if (!revSnap.empty) {
        setApprovedReviews(
          revSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Review, 'id'>),
          }))
        );
      } else {
        setApprovedReviews(SEED_REVIEWS);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'products');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const seedFirestoreCatalog = useCallback(async () => {
    const batch = writeBatch(db);
    for (const p of SEED_PRODUCTS) {
      const { id, ...rest } = p;
      batch.set(doc(db, 'products', id), {
        ...rest,
        promoPriceFcfa: rest.promoPriceFcfa ?? null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const z of SEED_DELIVERY_ZONES) {
      const { id, ...rest } = z;
      batch.set(doc(db, 'deliveryZones', id), rest);
    }
    for (const pr of SEED_PROMOS) {
      const { id, ...rest } = pr;
      batch.set(doc(db, 'promos', id), {
        ...rest,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'appConfig', 'seedState'), {
      seeded: true,
      seededAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      await refreshCatalog(true);
      showToast('Catalogue initial Ino synchronisé dans Firestore.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    }
  }, [refreshCatalog, showToast]);

  // Auth listener & profile hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserProfile(null);
        setIsAdmin(false);
        setUserOrders([]);
        setAuthReady(true);
        refreshCatalog(false);
        return;
      }

      let adminStatus =
        Boolean(firebaseUser.emailVerified) &&
        ADMIN_EMAILS.includes((firebaseUser.email || '').toLowerCase());

      if (!adminStatus && firebaseUser.emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (adminDoc.exists()) {
            adminStatus = true;
          }
        } catch {
          // non-admin user
        }
      }
      setIsAdmin(adminStatus);

      // Hydrate or create user profile
      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        } else {
          const initialProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || 'Cliente Ino',
            email: firebaseUser.email || '',
            phone: '',
            defaultCity: 'Douala',
            defaultAddress: '',
            addresses: [],
            favorites: localFavorites.slice(0, 50),
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
          setUserProfile(initialProfile);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
      }

      // Auto-seed once when admin logs in for the first time
      if (adminStatus) {
        try {
          const seedDoc = await getDoc(doc(db, 'appConfig', 'seedState'));
          if (!seedDoc.exists()) {
            await seedFirestoreCatalog();
          } else {
            await refreshCatalog(true);
          }
        } catch {
          await refreshCatalog(true);
        }
      } else {
        await refreshCatalog(false);
      }

      setAuthReady(true);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live listener for authenticated user's own orders
  useEffect(() => {
    if (!authReady || !user) return;
    const path = 'orders';
    const q = query(
      collection(db, path),
      where('customerUid', '==', user.uid),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Order, 'id'>),
          }))
          .sort((a, b) => {
            const ta =
              a.createdAt && typeof a.createdAt === 'object' && 'seconds' in a.createdAt
                ? (a.createdAt as { seconds: number }).seconds
                : 0;
            const tb =
              b.createdAt && typeof b.createdAt === 'object' && 'seconds' in b.createdAt
                ? (b.createdAt as { seconds: number }).seconds
                : 0;
            return tb - ta;
          });
        setUserOrders(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, user]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await signInWithGoogle();
      showToast('Connexion réussie. Bienvenue chez Ino.');
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Impossible de finaliser la connexion Google.';
      showToast(msg);
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOutUser();
    showToast('Vous êtes déconnectée.');
    navigate('accueil');
  }, [navigate, showToast]);

  const updateUserProfile = useCallback(
    async (patch: {
      displayName?: string;
      phone?: string;
      defaultCity?: string;
      defaultAddress?: string;
      addresses?: SavedAddress[];
    }) => {
      if (!user || !userProfile) return;
      const userRef = doc(db, 'users', user.uid);
      const safePatch = {
        displayName: (patch.displayName ?? userProfile.displayName).slice(0, 120),
        phone: (patch.phone ?? userProfile.phone ?? '').slice(0, 32),
        defaultCity: (patch.defaultCity ?? userProfile.defaultCity ?? '').slice(0, 80),
        defaultAddress: (patch.defaultAddress ?? userProfile.defaultAddress ?? '').slice(0, 240),
        addresses: (patch.addresses ?? userProfile.addresses ?? []).slice(0, 5),
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(userRef, safePatch);
        setUserProfile((prev) => (prev ? { ...prev, ...safePatch } : prev));
        showToast('Informations personnelles mises à jour.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [showToast, user, userProfile]
  );

  // Favorites
  const favorites = useMemo(() => {
    if (userProfile) return userProfile.favorites || [];
    return localFavorites;
  }, [localFavorites, userProfile]);

  const toggleFavorite = useCallback(
    async (productId: string) => {
      const exists = favorites.includes(productId);
      const next = exists
        ? favorites.filter((id) => id !== productId)
        : [productId, ...favorites].slice(0, 50);

      if (user && userProfile) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            favorites: next,
            updatedAt: serverTimestamp(),
          });
          setUserProfile((prev) => (prev ? { ...prev, favorites: next } : prev));
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
      } else {
        setLocalFavorites(next);
      }
      showToast(exists ? 'Retiré de vos favoris.' : 'Ajouté à vos favoris.');
    },
    [favorites, showToast, user, userProfile]
  );

  // Cart
  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (product.stock <= 0) {
        showToast('Ce modèle est actuellement en rupture de stock.');
        return;
      }
      const effectivePrice =
        product.promoPriceFcfa && product.promoPriceFcfa < product.priceFcfa
          ? product.promoPriceFcfa
          : product.priceFcfa;

      setCart((prev) => {
        const existing = prev.find((item) => item.productId === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((item) =>
            item.productId === product.id ? { ...item, quantity: nextQty } : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            priceFcfa: effectivePrice,
            image: product.images[0] || '',
            length: product.length,
            color: product.color,
            quantity: Math.min(product.stock, Math.max(1, quantity)),
          },
        ];
      });
      setCartDrawerOpen(true);
      showToast(`${product.name} ajouté au panier.`);
    },
    [showToast]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const updateCartQty = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: Math.min(20, quantity) } : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceFcfa * item.quantity, 0),
    [cart]
  );

  const applyPromoCode = useCallback(
    (codeInput: string) => {
      const normalized = codeInput.trim().toUpperCase();
      if (!normalized) return { ok: false, message: 'Veuillez saisir un code promo.' };
      const found = promos.find((p) => p.active && p.code.toUpperCase() === normalized);
      if (!found) {
        return { ok: false, message: 'Code promo invalide ou expiré.' };
      }
      if (cartSubtotal < found.minOrderFcfa) {
        return {
          ok: false,
          message: `Commande minimum de ${found.minOrderFcfa.toLocaleString('fr-FR')} FCFA requise.`,
        };
      }
      setAppliedPromo(found);
      return { ok: true, message: `Code ${found.code} appliqué avec succès.` };
    },
    [cartSubtotal, promos]
  );

  const clearPromoCode = useCallback(() => setAppliedPromo(null), []);

  const discountAmount = useMemo(() => {
    if (!appliedPromo || cartSubtotal < appliedPromo.minOrderFcfa) return 0;
    if (appliedPromo.discountType === 'percent') {
      return Math.round((cartSubtotal * appliedPromo.value) / 100);
    }
    return Math.min(cartSubtotal, appliedPromo.value);
  }, [appliedPromo, cartSubtotal]);

  const saveGuestOrderLocal = useCallback((order: Order) => {
    setGuestOrders((prev) => {
      const next = [order, ...prev].slice(0, 20);
      try {
        localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <StoreContext.Provider
      value={{
        route,
        selectedProductId,
        selectedCategory,
        searchQuery,
        setSearchQuery,
        navigate,
        authReady,
        user,
        userProfile,
        isAdmin,
        loginWithGoogle,
        logout,
        updateUserProfile,
        products,
        loadingCatalog,
        refreshCatalog,
        deliveryZones,
        promos,
        approvedReviews,
        usingSeedFallback,
        seedFirestoreCatalog,
        cart,
        cartDrawerOpen,
        setCartDrawerOpen,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        cartCount,
        cartSubtotal,
        appliedPromo,
        applyPromoCode,
        clearPromoCode,
        discountAmount,
        favorites,
        toggleFavorite,
        userOrders,
        guestOrders,
        saveGuestOrderLocal,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return ctx;
}
