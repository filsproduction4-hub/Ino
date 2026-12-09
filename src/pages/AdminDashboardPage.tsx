import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BarChart3,
  Check,
  Edit3,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  ShieldAlert,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STUDIO_IMAGES } from '../data/seedCatalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ContactMessage,
  DeliveryZone,
  ORDER_STATUSES,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  PromoCode,
  Review,
  UserProfile,
  WIG_CATEGORIES,
  WigCategory,
} from '../types/store';
import {
  formatDateFr,
  formatFcfa,
  generateSafeId,
  isWithinPeriod,
  slugify,
} from '../utils/format';

type AdminTab = 'stats' | 'products' | 'orders' | 'clients' | 'commercial' | 'moderation';

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    isAdmin,
    loginWithGoogle,
    products: publicProducts,
    refreshCatalog,
    usingSeedFallback,
    seedFirestoreCatalog,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('stats');
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [loading, setLoading] = useState(false);

  const [allProducts, setAllProducts] = useState<Product[]>(publicProducts);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allPromos, setAllPromos] = useState<PromoCode[]>([]);
  const [allZones, setAllZones] = useState<DeliveryZone[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [allMessages, setAllMessages] = useState<ContactMessage[]>([]);

  // Product Form Modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<WigCategory>('Lace frontal');
  const [pPrice, setPPrice] = useState('120000');
  const [pPromoPrice, setPPromoPrice] = useState('');
  const [pLength, setPLength] = useState('20 pouces');
  const [pColor, setPColor] = useState('Noir Naturel (1B)');
  const [pHairType, setPHairType] = useState('Cheveux 100% naturels');
  const [pStock, setPStock] = useState('10');
  const [pImage, setPImage] = useState(STUDIO_IMAGES.laceFrontalWave);
  const [pDesc, setPDesc] = useState('');
  const [pChars, setPChars] = useState('');
  const [pActive, setPActive] = useState(true);
  const [pFeatured, setPFeatured] = useState(false);
  const [pIsNew, setPIsNew] = useState(true);

  // Promo form
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoVal, setPromoVal] = useState('10');
  const [promoMin, setPromoMin] = useState('50000');

  // Zone form
  const [zoneCity, setZoneCity] = useState('');
  const [zoneFee, setZoneFee] = useState('2500');
  const [zoneDelay, setZoneDelay] = useState('24h – 48h');

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [prodSnap, ordSnap, usrSnap, prmSnap, znSnap, revSnap, msgSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'products'), limit(100))),
          getDocs(query(collection(db, 'orders'), limit(100))),
          getDocs(query(collection(db, 'users'), limit(100))),
          getDocs(query(collection(db, 'promos'), limit(50))),
          getDocs(query(collection(db, 'deliveryZones'), limit(50))),
          getDocs(query(collection(db, 'reviews'), limit(100))),
          getDocs(query(collection(db, 'contactMessages'), limit(100))),
        ]);

      if (!prodSnap.empty) {
        setAllProducts(
          prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
        );
      } else {
        setAllProducts(publicProducts);
      }

      setAllOrders(
        ordSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
      );
      setAllUsers(usrSnap.docs.map((d) => d.data() as UserProfile));
      setAllPromos(
        prmSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PromoCode, 'id'>) }))
      );
      setAllZones(
        znSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DeliveryZone, 'id'>) }))
      );
      setAllReviews(
        revSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }))
      );
      setAllMessages(
        msgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, publicProducts]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  // Stats computation filtered by period
  const stats = useMemo(() => {
    const periodOrders = allOrders.filter((o) => isWithinPeriod(o.createdAt, period));
    const periodUsers = allUsers.filter((u) => isWithinPeriod(u.createdAt, period));

    const totalOrders = periodOrders.length;
    const pendingOrders = periodOrders.filter(
      (o) => o.status !== 'Livrée' && o.status !== 'Annulée'
    ).length;
    const deliveredOrders = periodOrders.filter((o) => o.status === 'Livrée').length;
    const revenueFcfa = periodOrders
      .filter((o) => o.status !== 'Annulée')
      .reduce((sum, o) => sum + (o.totalAmountFcfa || 0), 0);

    const availableProducts = allProducts.filter((p) => p.active && p.stock > 0).length;
    const outOfStockProducts = allProducts.filter((p) => p.stock <= 0).length;

    const topProducts = [...allProducts]
      .sort((a, b) => b.salesCount - a.salesCount)
      .slice(0, 5);

    // Build 6-bucket bar chart from orders
    const buckets = ['S1', 'S2', 'S3', 'S4', 'S5', 'Actuel'];
    const bucketValues = [0, 0, 0, 0, 0, 0];
    periodOrders
      .filter((o) => o.status !== 'Annulée')
      .forEach((o, i) => {
        const idx = i % 6;
        bucketValues[idx] += o.totalAmountFcfa;
      });
    const maxBucket = Math.max(1, ...bucketValues);

    return {
      totalOrders,
      pendingOrders,
      deliveredOrders,
      revenueFcfa,
      availableProducts,
      outOfStockProducts,
      newClients: periodUsers.length,
      topProducts,
      buckets,
      bucketValues,
      maxBucket,
    };
  }, [allOrders, allProducts, allUsers, period]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center space-y-5">
        <ShieldAlert className="w-10 h-10 text-[#C9A24D] mx-auto" />
        <h1 className="font-display text-4xl font-semibold text-[#141417]">
          Espace Administrateur Protégé
        </h1>
        <p className="text-sm text-[#141417]/70 leading-relaxed">
          {user
            ? `Le compte connecté (${user.email}) ne dispose pas des droits d'administration Ino.`
            : 'Veuillez vous connecter avec le compte administrateur autorisé (tanetysibali@gmail.com) pour gérer le catalogue, les commandes, les paiements et les statistiques.'}
        </p>
        {!user && (
          <button
            type="button"
            onClick={loginWithGoogle}
            className="px-6 py-3 bg-[#141417] text-white text-xs font-medium"
          >
            Connexion Administrateur (Google)
          </button>
        )}
      </div>
    );
  }

  const openCreateProduct = () => {
    setEditingProduct(null);
    setPName('');
    setPCategory('Lace frontal');
    setPPrice('120000');
    setPPromoPrice('');
    setPLength('20 pouces');
    setPColor('Noir Naturel (1B)');
    setPHairType('Cheveux 100% naturels');
    setPStock('10');
    setPImage(STUDIO_IMAGES.laceFrontalWave);
    setPDesc('Perruque haut de gamme Ino confectionnée avec dentelle HD invisible.');
    setPChars('Dentelle HD transparente\nDensité 180%\nBonnet réglable sans colle');
    setPActive(true);
    setPFeatured(false);
    setPIsNew(true);
    setShowProductForm(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPCategory(p.category);
    setPPrice(String(p.priceFcfa));
    setPPromoPrice(p.promoPriceFcfa ? String(p.promoPriceFcfa) : '');
    setPLength(p.length);
    setPColor(p.color);
    setPHairType(p.hairType);
    setPStock(String(p.stock));
    setPImage(p.images[0] || STUDIO_IMAGES.laceFrontalWave);
    setPDesc(p.description);
    setPChars(p.characteristics.join('\n'));
    setPActive(p.active);
    setPFeatured(p.featured);
    setPIsNew(p.isNew);
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingProduct ? editingProduct.id : generateSafeId('ino_wig');
    const price = Math.max(1000, Number(pPrice) || 50000);
    const promo = pPromoPrice.trim() ? Number(pPromoPrice) : null;
    const validPromo = promo && promo > 0 && promo < price ? promo : null;

    const payload = {
      name: pName.trim().slice(0, 140),
      slug: slugify(pName),
      description: pDesc.trim().slice(0, 2000),
      priceFcfa: price,
      promoPriceFcfa: validPromo,
      category: pCategory,
      length: pLength.trim().slice(0, 40),
      color: pColor.trim().slice(0, 60),
      hairType: pHairType.trim().slice(0, 80),
      stock: Math.max(0, Number(pStock) || 0),
      active: pActive,
      featured: pFeatured,
      isNew: pIsNew,
      salesCount: editingProduct ? editingProduct.salesCount : 0,
      images: [pImage.trim() || STUDIO_IMAGES.laceFrontalWave],
      characteristics: pChars
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12),
      createdAt: editingProduct?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingProduct) {
        await updateDoc(doc(db, 'products', id), payload);
        showToast('Produit mis à jour.');
      } else {
        await setDoc(doc(db, 'products', id), payload);
        showToast('Nouvelle perruque ajoutée au catalogue.');
      }
      setShowProductForm(false);
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'products', id));
      showToast('Produit supprimé.');
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
    }
  };

  const handleUpdateOrder = async (
    order: Order,
    nextStatus: OrderStatus,
    nextPaymentStatus: PaymentStatus
  ) => {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: nextStatus,
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderTracking', order.orderNumber), {
      status: nextStatus,
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      setAllOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status: nextStatus, paymentStatus: nextPaymentStatus }
            : o
        )
      );
      showToast(`Commande ${order.orderNumber} mise à jour (${nextStatus}).`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleToggleUserStatus = async (u: UserProfile) => {
    const next = u.status === 'active' ? 'suspended' : 'active';
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        status: next,
        updatedAt: serverTimestamp(),
      });
      setAllUsers((prev) =>
        prev.map((item) => (item.uid === u.uid ? { ...item, status: next } : item))
      );
      showToast(`Compte de ${u.displayName} : ${next}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${u.uid}`);
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 3) return;
    const id = generateSafeId('promo');
    try {
      await setDoc(doc(db, 'promos', id), {
        code,
        discountType: promoType,
        value: Math.max(1, Number(promoVal) || 10),
        minOrderFcfa: Math.max(0, Number(promoMin) || 0),
        active: true,
        createdAt: serverTimestamp(),
      });
      setPromoCode('');
      showToast(`Code promo ${code} créé.`);
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `promos/${id}`);
    }
  };

  const handleTogglePromo = async (pr: PromoCode) => {
    try {
      await updateDoc(doc(db, 'promos', pr.id), { active: !pr.active });
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `promos/${pr.id}`);
    }
  };

  const handleCreateZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneCity.trim()) return;
    const id = generateSafeId('zone');
    try {
      await setDoc(doc(db, 'deliveryZones', id), {
        city: zoneCity.trim().slice(0, 80),
        feeFcfa: Math.max(0, Number(zoneFee) || 0),
        estimatedDays: zoneDelay.trim().slice(0, 40),
        active: true,
      });
      setZoneCity('');
      showToast('Zone de livraison ajoutée.');
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `deliveryZones/${id}`);
    }
  };

  const handleModerateReview = async (
    rev: Review,
    decision: 'approved' | 'rejected'
  ) => {
    try {
      await updateDoc(doc(db, 'reviews', rev.id), { status: decision });
      setAllReviews((prev) =>
        prev.map((r) => (r.id === rev.id ? { ...r, status: decision } : r))
      );
      showToast(decision === 'approved' ? 'Avis publié.' : 'Avis masqué.');
      refreshCatalog();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reviews/${rev.id}`);
    }
  };

  const handleMarkMessageRead = async (msg: ContactMessage) => {
    try {
      await updateDoc(doc(db, 'contactMessages', msg.id), { read: true });
      setAllMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, read: true } : m))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${msg.id}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-black/[0.08]">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            Administration Ino
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
            Tableau de bord de la boutique
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {usingSeedFallback && (
            <button
              type="button"
              onClick={async () => {
                await seedFirestoreCatalog();
                await loadAdminData();
              }}
              className="px-4 py-2.5 bg-[#C9A24D] text-[#141417] text-xs font-semibold hover:bg-[#d8b463]"
            >
              Initialiser le catalogue Ino dans Firestore
            </button>
          )}
          <button
            type="button"
            onClick={loadAdminData}
            disabled={loading}
            className="px-4 py-2.5 border border-black/15 bg-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#FAF0F2]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            ['stats', 'Statistiques', BarChart3],
            ['products', `Produits (${allProducts.length})`, Package],
            ['orders', `Commandes (${allOrders.length})`, Package],
            ['clients', `Clients (${allUsers.length})`, Users],
            ['commercial', 'Promotions & Livraisons', Tag],
            ['moderation', `Avis & Messages (${allReviews.filter((r) => r.status === 'pending').length + allMessages.filter((m) => !m.read).length})`, MessageSquare],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-4 py-2.5 text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition-colors ${
              activeTab === id
                ? 'bg-[#141417] text-white border-[#141417]'
                : 'bg-white text-[#141417]/75 border-black/10 hover:border-black/30'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: STATISTIQUES & ANALYSES */}
      {activeTab === 'stats' && (
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Performances & Analyses
            </h2>
            <div className="inline-flex border border-black/15 bg-white">
              {(
                [
                  ['day', 'Jour'],
                  ['week', 'Semaine'],
                  ['month', 'Mois'],
                  ['year', 'Année'],
                ] as const
              ).map(([p, label]) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3.5 py-2 text-xs font-medium ${
                    period === p
                      ? 'bg-[#141417] text-white'
                      : 'text-[#141417]/70 hover:bg-[#FAF0F2]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="bg-white border border-black/[0.08] p-5">
              <p className="text-xs text-[#141417]/60">Total commandes</p>
              <p className="text-2xl font-bold text-[#141417] mt-1 tabular-nums">
                {stats.totalOrders}
              </p>
            </div>
            <div className="bg-white border border-black/[0.08] p-5">
              <p className="text-xs text-[#141417]/60">En attente</p>
              <p className="text-2xl font-bold text-[#A6802E] mt-1 tabular-nums">
                {stats.pendingOrders}
              </p>
            </div>
            <div className="bg-white border border-black/[0.08] p-5">
              <p className="text-xs text-[#141417]/60">Livrées</p>
              <p className="text-2xl font-bold text-[#141417] mt-1 tabular-nums">
                {stats.deliveredOrders}
              </p>
            </div>
            <div className="bg-white border border-black/[0.08] p-5">
              <p className="text-xs text-[#141417]/60">Disponibles / Ruptures</p>
              <p className="text-2xl font-bold text-[#141417] mt-1 tabular-nums">
                {stats.availableProducts} / {stats.outOfStockProducts}
              </p>
            </div>
            <div className="bg-white border border-black/[0.08] p-5 col-span-2 lg:col-span-1">
              <p className="text-xs text-[#141417]/60">Chiffre d’affaires</p>
              <p className="text-xl font-bold text-[#141417] mt-1 tabular-nums">
                {formatFcfa(stats.revenueFcfa)}
              </p>
            </div>
            <div className="bg-white border border-black/[0.08] p-5">
              <p className="text-xs text-[#141417]/60">Nouveaux clients</p>
              <p className="text-2xl font-bold text-[#141417] mt-1 tabular-nums">
                {stats.newClients}
              </p>
            </div>
          </div>

          {/* Chart & Top Products */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 bg-white border border-black/[0.08] p-6">
              <h3 className="font-display text-xl font-semibold text-[#141417] mb-4">
                Évolution des ventes (FCFA)
              </h3>
              <div className="h-52 flex items-end justify-between gap-4 pt-6 border-b border-black/10">
                {stats.buckets.map((label, idx) => {
                  const val = stats.bucketValues[idx];
                  const pct = Math.max(8, Math.round((val / stats.maxBucket) * 100));
                  return (
                    <div key={label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] text-[#141417]/65 tabular-nums">
                        {val > 0 ? `${Math.round(val / 1000)}k` : '0'}
                      </span>
                      <div
                        className="w-full max-w-[44px] bg-[#141417] transition-all"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between gap-4 pt-2 text-xs text-[#141417]/60">
                {stats.buckets.map((label) => (
                  <span key={label} className="flex-1 text-center">
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-black/[0.08] p-6">
              <h3 className="font-display text-xl font-semibold text-[#141417] mb-4">
                Produits les plus vendus
              </h3>
              <div className="divide-y divide-black/[0.06]">
                {stats.topProducts.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-[#141417] truncate">{p.name}</p>
                      <p className="text-xs text-[#141417]/55">{p.category}</p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums shrink-0">
                      {p.salesCount} ventes
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GESTION DES PRODUITS */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Catalogue des perruques
            </h2>
            <button
              type="button"
              onClick={openCreateProduct}
              className="px-5 py-2.5 bg-[#141417] text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4 text-[#C9A24D]" />
              <span>Ajouter une perruque</span>
            </button>
          </div>

          <div className="bg-white border border-black/[0.08] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F8] border-b border-black/[0.08] text-xs uppercase text-[#141417]/60">
                <tr>
                  <th className="py-3.5 px-4">Modèle</th>
                  <th className="py-3.5 px-4">Catégorie</th>
                  <th className="py-3.5 px-4">Prix</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {allProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 object-cover bg-[#FAF0F2] shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-[#141417]">{p.name}</p>
                          <p className="text-xs text-[#141417]/55">
                            {p.length} · {p.color}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">{p.category}</td>
                    <td className="py-3.5 px-4 tabular-nums">
                      <p className="font-medium">{formatFcfa(p.promoPriceFcfa || p.priceFcfa)}</p>
                      {p.promoPriceFcfa && (
                        <p className="text-xs text-[#141417]/45 line-through">
                          {formatFcfa(p.priceFcfa)}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums">{p.stock}</td>
                    <td className="py-3.5 px-4 text-xs">
                      {p.active ? 'Actif' : 'Désactivé'}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="p-2 border border-black/10 hover:bg-[#FAF0F2]"
                        aria-label={`Modifier ${p.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-2 border border-black/10 hover:text-red-700"
                        aria-label={`Supprimer ${p.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: GESTION DES COMMANDES & LIVRAISONS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#141417]">
            Commandes & Suivi des paiements
          </h2>

          {allOrders.length === 0 ? (
            <div className="bg-white border border-black/[0.08] p-10 text-center text-sm text-[#141417]/65">
              Aucune commande enregistrée pour le moment.
            </div>
          ) : (
            <div className="space-y-4">
              {allOrders.map((order) => (
                <div key={order.id} className="bg-white border border-black/[0.08] p-6 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-black/[0.06]">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#141417]">
                        {order.orderNumber} · {formatDateFr(order.createdAt)}
                      </p>
                      <p className="text-sm font-medium text-[#141417] mt-1">
                        {order.customerName} — {order.customerPhone}
                      </p>
                      <p className="text-xs text-[#141417]/65">
                        {order.deliveryMode} · {order.city} — {order.address}
                      </p>
                    </div>

                    <div className="text-left md:text-right tabular-nums">
                      <p className="text-lg font-bold text-[#141417]">
                        {formatFcfa(order.totalAmountFcfa)}
                      </p>
                      <p className="text-xs text-[#141417]/65">{order.paymentMethod}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-[#141417]/75 space-y-1">
                      {order.items.map((it, idx) => (
                        <p key={idx}>
                          {it.name} × {it.quantity} ({formatFcfa(it.priceFcfa * it.quantity)})
                        </p>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        aria-label="Statut de la commande"
                        value={order.status}
                        onChange={(e) =>
                          handleUpdateOrder(
                            order,
                            e.target.value as OrderStatus,
                            order.paymentStatus
                          )
                        }
                        className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs font-medium"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Statut du paiement"
                        value={order.paymentStatus}
                        onChange={(e) =>
                          handleUpdateOrder(
                            order,
                            order.status,
                            e.target.value as PaymentStatus
                          )
                        }
                        className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs font-medium"
                      >
                        <option value="En attente">Paiement : En attente</option>
                        <option value="Payé">Paiement : Payé</option>
                        <option value="Échoué">Paiement : Échoué</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: GESTION DES CLIENTS */}
      {activeTab === 'clients' && (
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#141417]">
            Comptes clients ({allUsers.length})
          </h2>
          <div className="bg-white border border-black/[0.08] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F8] border-b border-black/[0.08] text-xs uppercase text-[#141417]/60">
                <tr>
                  <th className="py-3.5 px-4">Cliente</th>
                  <th className="py-3.5 px-4">Téléphone / Ville</th>
                  <th className="py-3.5 px-4">Commandes</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {allUsers.map((u) => {
                  const ordersCount = allOrders.filter((o) => o.customerUid === u.uid).length;
                  return (
                    <tr key={u.uid}>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold">{u.displayName}</p>
                        <p className="text-xs text-[#141417]/60">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {u.phone || '—'} · {u.defaultCity || '—'}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">{ordersCount}</td>
                      <td className="py-3.5 px-4 text-xs">
                        {u.status === 'active' ? 'Actif' : 'Suspendu'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleUserStatus(u)}
                          className="px-3 py-1.5 border border-black/15 text-xs hover:bg-[#FAF0F2]"
                        >
                          {u.status === 'active' ? 'Suspendre' : 'Réactiver'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: PROMOTIONS & ZONES DE LIVRAISON */}
      {activeTab === 'commercial' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border border-black/[0.08] p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Codes de réduction
            </h2>
            <form onSubmit={handleCreatePromo} className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Code (ex: VIP15)"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs uppercase"
              />
              <select
                value={promoType}
                onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed')}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              >
                <option value="percent">Pourcentage (%)</option>
                <option value="fixed">Montant fixe (FCFA)</option>
              </select>
              <input
                type="number"
                required
                placeholder="Valeur"
                value={promoVal}
                onChange={(e) => setPromoVal(e.target.value)}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              />
              <input
                type="number"
                required
                placeholder="Min commande FCFA"
                value={promoMin}
                onChange={(e) => setPromoMin(e.target.value)}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              />
              <button
                type="submit"
                className="col-span-2 py-2.5 bg-[#141417] text-white text-xs font-medium"
              >
                Créer le code promo
              </button>
            </form>

            <div className="divide-y divide-black/[0.06]">
              {allPromos.map((pr) => (
                <div key={pr.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-mono font-semibold text-sm">{pr.code}</p>
                    <p className="text-[#141417]/60">
                      {pr.discountType === 'percent' ? `${pr.value}%` : formatFcfa(pr.value)} · Min{' '}
                      {formatFcfa(pr.minOrderFcfa)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTogglePromo(pr)}
                    className="px-3 py-1.5 border border-black/15"
                  >
                    {pr.active ? 'Actif' : 'Inactif'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-black/[0.08] p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Zones et frais de livraison
            </h2>
            <form onSubmit={handleCreateZone} className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Ville"
                value={zoneCity}
                onChange={(e) => setZoneCity(e.target.value)}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              />
              <input
                type="number"
                required
                placeholder="Frais FCFA"
                value={zoneFee}
                onChange={(e) => setZoneFee(e.target.value)}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Délai (ex: 24h)"
                value={zoneDelay}
                onChange={(e) => setZoneDelay(e.target.value)}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              />
              <button
                type="submit"
                className="col-span-3 py-2.5 bg-[#141417] text-white text-xs font-medium"
              >
                Ajouter une zone de livraison
              </button>
            </form>

            <div className="divide-y divide-black/[0.06]">
              {allZones.map((z) => (
                <div key={z.id} className="py-3 flex items-center justify-between text-xs">
                  <span className="font-semibold text-sm">{z.city}</span>
                  <span className="tabular-nums">
                    {formatFcfa(z.feeFcfa)} · {z.estimatedDays}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: MODÉRATION DES AVIS & MESSAGES */}
      {activeTab === 'moderation' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border border-black/[0.08] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Modération des avis ({allReviews.length})
            </h2>
            {allReviews.length === 0 ? (
              <p className="text-xs text-[#141417]/60">Aucun avis soumis.</p>
            ) : (
              <div className="space-y-3">
                {allReviews.map((rev) => (
                  <div key={rev.id} className="p-4 bg-[#FAF8F8] border border-black/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">
                        {rev.authorName} · {rev.rating}/5
                      </span>
                      <span className="uppercase text-[11px] font-medium">
                        {rev.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#141417]/80">{rev.comment}</p>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleModerateReview(rev, 'approved')}
                        className="px-3 py-1 bg-[#141417] text-white text-[11px] inline-flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approuver</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModerateReview(rev, 'rejected')}
                        className="px-3 py-1 border border-black/15 text-[11px] inline-flex items-center gap-1"
                      >
                        <X className="w-3 h-3" />
                        <span>Masquer</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-black/[0.08] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Messages clients ({allMessages.length})
            </h2>
            {allMessages.length === 0 ? (
              <p className="text-xs text-[#141417]/60">Aucun message reçu.</p>
            ) : (
              <div className="space-y-3">
                {allMessages.map((msg) => (
                  <div key={msg.id} className="p-4 bg-[#FAF8F8] border border-black/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">
                        {msg.name} ({msg.email})
                      </span>
                      <span>{msg.read ? 'Lu' : 'Nouveau'}</span>
                    </div>
                    <p className="text-xs font-semibold">{msg.subject}</p>
                    <p className="text-xs text-[#141417]/80">{msg.message}</p>
                    {!msg.read && (
                      <button
                        type="button"
                        onClick={() => handleMarkMessageRead(msg)}
                        className="text-xs font-semibold text-[#A6802E] underline"
                      >
                        Marquer comme lu
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Product Create / Edit Modal */}
      {showProductForm && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-black/10 p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-black/10">
              <h2 className="font-display text-2xl font-semibold">
                {editingProduct ? 'Modifier le modèle' : 'Nouvelle perruque'}
              </h2>
              <button type="button" onClick={() => setShowProductForm(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nom *</label>
                  <input
                    type="text"
                    required
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Catégorie *</label>
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value as WigCategory)}
                    className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                  >
                    {WIG_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Prix FCFA *</label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Prix promo FCFA</label>
                  <input
                    type="number"
                    value={pPromoPrice}
                    onChange={(e) => setPPromoPrice(e.target.value)}
                    placeholder="Optionnel"
                    className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Longueur</label>
                  <input
                    type="text"
                    required
                    value={pLength}
                    onChange={(e) => setPLength(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Couleur</label>
                  <input
                    type="text"
                    required
                    value={pColor}
                    onChange={(e) => setPColor(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Type de cheveux</label>
                  <input
                    type="text"
                    required
                    value={pHairType}
                    onChange={(e) => setPHairType(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Photo (studio ou URL)</label>
                <div className="flex gap-2">
                  <select
                    value={pImage}
                    onChange={(e) => setPImage(e.target.value)}
                    className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
                  >
                    <option value={STUDIO_IMAGES.laceFrontalWave}>Studio Body Wave</option>
                    <option value={STUDIO_IMAGES.bobSilkyStraight}>Studio Carré Bob</option>
                    <option value={STUDIO_IMAGES.curlyDeepAfro}>Studio Bouclée</option>
                    <option value={STUDIO_IMAGES.coloredHoneyBlonde}>Studio Balayage Miel</option>
                    <option value={STUDIO_IMAGES.pixieShortChic}>Studio Pixie Courte</option>
                  </select>
                  <input
                    type="text"
                    value={pImage}
                    onChange={(e) => setPImage(e.target.value)}
                    className="flex-1 px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Caractéristiques (1 par ligne)
                </label>
                <textarea
                  rows={3}
                  value={pChars}
                  onChange={(e) => setPChars(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-5 text-xs">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={pActive} onChange={(e) => setPActive(e.target.checked)} />
                  <span>Produit actif en boutique</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} />
                  <span>Mettre en vedette</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={pIsNew} onChange={(e) => setPIsNew(e.target.checked)} />
                  <span>Marquer Nouveauté</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-black/10">
                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="px-5 py-2.5 border border-black/15 text-xs font-medium"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#141417] text-white text-xs font-medium"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
