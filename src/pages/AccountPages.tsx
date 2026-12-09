import React, { useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  LogOut,
  MapPin,
  Package,
  Plus,
  Search,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { db } from '../firebase';
import { ORDER_STATUSES, OrderTracking, SavedAddress } from '../types/store';
import { formatDateFr, formatFcfa, generateSafeId } from '../utils/format';

export const AccountPages: React.FC = () => {
  const {
    route,
    navigate,
    user,
    userProfile,
    loginWithGoogle,
    logout,
    updateUserProfile,
    products,
    favorites,
    userOrders,
    guestOrders,
    deliveryZones,
    showToast,
  } = useStore();

  // Profile form state
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [defaultCity, setDefaultCity] = useState(userProfile?.defaultCity || 'Douala');
  const [defaultAddress, setDefaultAddress] = useState(userProfile?.defaultAddress || '');
  const [newAddrLabel, setNewAddrLabel] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('Douala');
  const [newAddrLine, setNewAddrLine] = useState('');

  // Order tracking lookup state
  const [trackCode, setTrackCode] = useState('');
  const [trackedResult, setTrackedResult] = useState<OrderTracking | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  React.useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setDefaultCity(userProfile.defaultCity || 'Douala');
      setDefaultAddress(userProfile.defaultAddress || '');
    }
  }, [userProfile]);

  const favoriteProducts = useMemo(
    () => products.filter((p) => favorites.includes(p.id)),
    [favorites, products]
  );

  const displayedOrders = useMemo(() => {
    if (user) {
      const seen = new Set(userOrders.map((o) => o.orderNumber));
      return [...userOrders, ...guestOrders.filter((g) => !seen.has(g.orderNumber))];
    }
    return guestOrders;
  }, [guestOrders, user, userOrders]);

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackCode.trim().toUpperCase();
    if (!cleaned) return;
    setTrackingLoading(true);
    setTrackError(null);
    setTrackedResult(null);
    try {
      const snap = await getDoc(doc(db, 'orderTracking', cleaned));
      if (snap.exists()) {
        setTrackedResult(snap.data() as OrderTracking);
      } else {
        setTrackError(`Aucune commande trouvée avec le numéro ${cleaned}.`);
      }
    } catch {
      setTrackError('Format de numéro invalide. Exemple : INO-20261208-1234A');
    } finally {
      setTrackingLoading(false);
    }
  };

  // --- CONNEXION / INSCRIPTION ---
  if (route === 'connexion' || route === 'inscription') {
    const isSignup = route === 'inscription';
    if (user) {
      return (
        <div className="max-w-lg mx-auto px-6 py-16 text-center space-y-5">
          <h1 className="font-display text-4xl font-semibold text-[#141417]">
            Vous êtes connectée
          </h1>
          <p className="text-sm text-[#141417]/70">
            Connectée en tant que <span className="font-semibold">{user.email}</span>.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('mon-compte')}
              className="px-6 py-3 bg-[#141417] text-white text-xs font-medium"
            >
              Accéder à mon compte
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-6 py-3 border border-black/15 text-xs font-medium"
            >
              Déconnexion
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-md mx-auto px-6 py-16">
        <div className="bg-white border border-black/[0.08] p-8 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
              Espace Client Ino
            </p>
            <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
              {isSignup ? 'Créer un compte gratuit' : 'Connexion'}
            </h1>
            <p className="text-sm text-[#141417]/70 mt-2 leading-relaxed">
              {isSignup
                ? 'Inscription 100% gratuite et facultative : retrouvez votre historique de commandes, vos adresses et vos favoris sur tous vos appareils.'
                : 'Accédez à vos commandes, adresses de livraison et perruques favorites.'}
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              await loginWithGoogle();
              navigate('mon-compte');
            }}
            className="w-full py-3.5 px-5 bg-[#141417] text-white text-sm font-medium hover:bg-[#2A2A32] transition-colors flex items-center justify-center gap-2.5"
          >
            <UserIcon className="w-4 h-4 text-[#C9A24D]" />
            <span>
              {isSignup ? 'Créer mon compte avec Google' : 'Continuer avec Google'}
            </span>
          </button>

          <div className="pt-4 border-t border-black/[0.08] text-xs text-[#141417]/65 flex items-center justify-between">
            <span>
              {isSignup ? 'Déjà inscrite ?' : 'Pas encore de compte ?'}
            </span>
            <button
              type="button"
              onClick={() => navigate(isSignup ? 'connexion' : 'inscription')}
              className="font-semibold text-[#141417] hover:text-[#A6802E]"
            >
              {isSignup ? 'Se connecter' : 'Créer un compte gratuit'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- MES FAVORIS ---
  if (route === 'mes-favoris') {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="pb-6 border-b border-black/[0.08] flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
              Sélection personnelle
            </p>
            <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
              Mes Favoris ({favoriteProducts.length})
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('boutique')}
            className="text-xs font-semibold text-[#141417] hover:text-[#A6802E]"
          >
            Découvrir d’autres modèles
          </button>
        </div>

        {favoriteProducts.length === 0 ? (
          <div className="my-12 bg-white border border-black/[0.08] p-12 text-center space-y-4">
            <p className="font-display text-2xl text-[#141417]">
              Aucun modèle dans vos favoris
            </p>
            <p className="text-sm text-[#141417]/65">
              Cliquez sur le cœur d’une perruque pour la retrouver facilement ici.
            </p>
            <button
              type="button"
              onClick={() => navigate('boutique')}
              className="px-6 py-3 bg-[#141417] text-white text-xs font-medium"
            >
              Explorer la boutique
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoriteProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    );
  }

  // --- MES COMMANDES & SUIVI ---
  if (route === 'mes-commandes') {
    return (
      <div className="max-w-5xl mx-auto px-6 py-12 space-y-10">
        <div className="pb-6 border-b border-black/[0.08]">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            Suivi & Historique
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
            Mes Commandes & Suivi de Livraison
          </h1>
        </div>

        {/* Public order number lookup */}
        <section className="bg-white border border-black/[0.08] p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Suivre une commande par numéro
            </h2>
            <p className="text-xs text-[#141417]/65 mt-1">
              Utile notamment si vous avez commandé sans créer de compte.
            </p>
          </div>

          <form onSubmit={handleTrackOrder} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#141417]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Ex : INO-20261208-4821A"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm font-mono uppercase focus:outline-none focus:border-[#C9A24D]"
              />
            </div>
            <button
              type="submit"
              disabled={trackingLoading}
              className="px-6 py-2.5 bg-[#141417] text-white text-xs font-medium hover:bg-[#2A2A32]"
            >
              {trackingLoading ? 'Recherche...' : 'Vérifier le statut'}
            </button>
          </form>

          {trackError && <p className="text-xs text-red-700">{trackError}</p>}

          {trackedResult && (
            <div className="bg-[#FAF0F2] p-5 border border-black/[0.06] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-base font-semibold text-[#141417]">
                    {trackedResult.orderNumber}
                  </p>
                  <p className="text-xs text-[#141417]/70 mt-0.5">
                    {trackedResult.deliveryMode} · {trackedResult.city} · Paiement : {trackedResult.paymentStatus}
                  </p>
                </div>
                <p className="text-sm font-bold tabular-nums">
                  {formatFcfa(trackedResult.totalAmountFcfa)}
                </p>
              </div>

              {/* 7-step delivery timeline */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2">
                {ORDER_STATUSES.filter((s) => s !== 'Annulée').map((step, idx) => {
                  const currentIdx = ORDER_STATUSES.indexOf(trackedResult.status);
                  const reached =
                    trackedResult.status !== 'Annulée' && idx <= currentIdx;
                  return (
                    <div
                      key={step}
                      className={`p-2 text-[11px] border ${
                        reached
                          ? 'bg-[#141417] text-white border-[#141417]'
                          : 'bg-white text-[#141417]/50 border-black/10'
                      }`}
                    >
                      {step}
                    </div>
                  );
                })}
              </div>
              {trackedResult.status === 'Annulée' && (
                <p className="text-xs font-semibold text-red-700">
                  Statut : Commande annulée
                </p>
              )}
            </div>
          )}
        </section>

        {/* Orders List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Historique des commandes ({displayedOrders.length})
            </h2>
            {!user && (
              <button
                type="button"
                onClick={loginWithGoogle}
                className="text-xs font-semibold text-[#A6802E] hover:underline"
              >
                Se connecter pour synchroniser
              </button>
            )}
          </div>

          {displayedOrders.length === 0 ? (
            <div className="bg-white border border-black/[0.08] p-10 text-center space-y-3">
              <Package className="w-8 h-8 text-[#C9A24D] mx-auto" />
              <p className="text-sm text-[#141417]/70">
                Aucune commande enregistrée pour le moment.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {displayedOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-black/[0.08] p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-black/[0.06]">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#141417]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-[#141417]/60 mt-0.5">
                        {formatDateFr(order.createdAt)} · {order.deliveryMode} ({order.city})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#141417] tabular-nums">
                        {formatFcfa(order.totalAmountFcfa)}
                      </p>
                      <p className="text-xs text-[#A6802E] font-medium mt-0.5">
                        {order.status} · Paiement : {order.paymentStatus}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-[#141417]/80">
                        <span>
                          {it.name} × {it.quantity}
                        </span>
                        <span className="tabular-nums">
                          {formatFcfa(it.priceFcfa * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // --- MON COMPTE ---
  if (!user || !userProfile) {
    return (
      <div className="max-w-lg mx-auto px-6 py-16 text-center space-y-5">
        <h1 className="font-display text-4xl font-semibold text-[#141417]">
          Mon Compte
        </h1>
        <p className="text-sm text-[#141417]/70">
          Connectez-vous pour gérer vos informations personnelles et vos adresses de livraison.
        </p>
        <button
          type="button"
          onClick={loginWithGoogle}
          className="px-6 py-3 bg-[#141417] text-white text-xs font-medium"
        >
          Connexion avec Google
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserProfile({
      displayName,
      phone,
      defaultCity,
      defaultAddress,
    });
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrLabel.trim() || !newAddrLine.trim()) return;
    if ((userProfile.addresses || []).length >= 5) {
      showToast('Maximum 5 adresses enregistrées.');
      return;
    }
    const next: SavedAddress[] = [
      ...(userProfile.addresses || []),
      {
        id: generateSafeId('addr'),
        label: newAddrLabel.trim().slice(0, 40),
        city: newAddrCity,
        address: newAddrLine.trim().slice(0, 200),
      },
    ];
    await updateUserProfile({ addresses: next });
    setNewAddrLabel('');
    setNewAddrLine('');
  };

  const handleDeleteAddress = async (id: string) => {
    const next = (userProfile.addresses || []).filter((a) => a.id !== id);
    await updateUserProfile({ addresses: next });
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 space-y-10">
      <div className="pb-6 border-b border-black/[0.08] flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            Espace Client
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
            Bonjour, {userProfile.displayName}
          </h1>
          <p className="text-xs text-[#141417]/60 mt-1">{userProfile.email}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('mes-commandes')}
            className="px-4 py-2.5 border border-black/15 text-xs font-medium hover:bg-[#FAF0F2]"
          >
            Mes commandes
          </button>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2.5 bg-[#141417] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-6 bg-white border border-black/[0.08] p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#141417]">
            Informations personnelles
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
              Nom complet
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
              Numéro de téléphone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+237 6XX XXX XXX"
              className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                Ville par défaut
              </label>
              <select
                value={defaultCity}
                onChange={(e) => setDefaultCity(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
              >
                {deliveryZones.map((z) => (
                  <option key={z.id} value={z.city}>
                    {z.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                Adresse principale
              </label>
              <input
                type="text"
                value={defaultAddress}
                onChange={(e) => setDefaultAddress(e.target.value)}
                placeholder="Quartier, rue..."
                className="w-full px-3 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-[#141417] text-white text-xs font-medium hover:bg-[#2A2A32]"
          >
            Enregistrer mes informations
          </button>
        </form>

        <div className="lg:col-span-6 bg-white border border-black/[0.08] p-6 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-[#141417]">
            Adresses de livraison enregistrées
          </h2>

          {(userProfile.addresses || []).length === 0 ? (
            <p className="text-xs text-[#141417]/60">
              Aucune adresse secondaire enregistrée.
            </p>
          ) : (
            <div className="space-y-3">
              {userProfile.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-3.5 bg-[#FAF8F8] border border-black/10 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#A6802E] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#141417]">{addr.label}</p>
                      <p className="text-xs text-[#141417]/70">
                        {addr.city} — {addr.address}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="Supprimer l'adresse"
                    className="text-[#141417]/45 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddAddress} className="pt-4 border-t border-black/[0.08] space-y-3">
            <p className="text-xs font-semibold text-[#141417]/75">Ajouter une adresse</p>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Libellé (ex: Bureau)"
                value={newAddrLabel}
                onChange={(e) => setNewAddrLabel(e.target.value)}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              />
              <select
                value={newAddrCity}
                onChange={(e) => setNewAddrCity(e.target.value)}
                className="px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              >
                {deliveryZones.map((z) => (
                  <option key={z.id} value={z.city}>
                    {z.city}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Quartier, rue, repère..."
                value={newAddrLine}
                onChange={(e) => setNewAddrLine(e.target.value)}
                className="flex-1 px-3 py-2 bg-[#FAF8F8] border border-black/15 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#141417] text-white text-xs font-medium inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
