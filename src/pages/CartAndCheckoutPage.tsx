import React, { useMemo, useState } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { CheckCircle2, Minus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DeliveryMode,
  Order,
  PAYMENT_METHODS,
  PaymentMethod,
} from '../types/store';
import {
  formatFcfa,
  generateOrderNumber,
  generateSafeId,
  validatePhone,
} from '../utils/format';

export const CartAndCheckoutPage: React.FC = () => {
  const {
    route,
    navigate,
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartSubtotal,
    appliedPromo,
    applyPromoCode,
    clearPromoCode,
    discountAmount,
    deliveryZones,
    user,
    userProfile,
    saveGuestOrderLocal,
    showToast,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);

  // Checkout form state
  const [customerName, setCustomerName] = useState(
    userProfile?.displayName || user?.displayName || ''
  );
  const [customerPhone, setCustomerPhone] = useState(userProfile?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(
    userProfile?.email || user?.email || ''
  );
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('Livraison à domicile');
  const [city, setCity] = useState(
    userProfile?.defaultCity || deliveryZones[0]?.city || 'Douala'
  );
  const [address, setAddress] = useState(userProfile?.defaultAddress || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    'Paiement à la livraison'
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  React.useEffect(() => {
    if (userProfile) {
      setCustomerName((prev) => prev || userProfile.displayName || '');
      setCustomerPhone((prev) => prev || userProfile.phone || '');
      setCustomerEmail((prev) => prev || userProfile.email || '');
      if (userProfile.defaultCity) setCity(userProfile.defaultCity);
      if (userProfile.defaultAddress) setAddress(userProfile.defaultAddress);
    }
  }, [userProfile]);

  const selectedZone = useMemo(
    () => deliveryZones.find((z) => z.city === city) || deliveryZones[0],
    [city, deliveryZones]
  );

  const deliveryFee = useMemo(() => {
    if (deliveryMode === 'Retrait en boutique') return 0;
    if (cartSubtotal >= 100000) return 0;
    return selectedZone ? selectedZone.feeFcfa : 3000;
  }, [cartSubtotal, deliveryMode, selectedZone]);

  const totalAmount = Math.max(1000, cartSubtotal - discountAmount + deliveryFee);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoFeedback(res.message);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Votre panier est vide.');
      return;
    }
    if (customerName.trim().length < 2) {
      showToast('Veuillez indiquer votre nom complet.');
      return;
    }
    if (!validatePhone(customerPhone)) {
      showToast('Veuillez saisir un numéro de téléphone valide.');
      return;
    }
    const finalAddress =
      deliveryMode === 'Retrait en boutique'
        ? 'Retrait à la boutique Ino — Akwa, Douala'
        : address.trim();
    if (finalAddress.length < 2) {
      showToast('Veuillez indiquer votre adresse complète de livraison.');
      return;
    }

    setSubmitting(true);
    const orderId = generateSafeId('ord');
    const orderNumber = generateOrderNumber();

    const orderPayload = {
      orderNumber,
      customerUid: user?.uid || null,
      customerName: customerName.trim().slice(0, 120),
      customerPhone: customerPhone.trim().slice(0, 32),
      customerEmail: customerEmail.trim() ? customerEmail.trim().slice(0, 180) : null,
      city: city.trim().slice(0, 80),
      address: finalAddress.slice(0, 240),
      deliveryMode,
      paymentMethod,
      paymentStatus: 'En attente' as const,
      status: 'Commande reçue' as const,
      items: cart.slice(0, 20).map((item) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        priceFcfa: item.priceFcfa,
        image: item.image,
        length: item.length,
        color: item.color,
      })),
      subtotalFcfa: cartSubtotal,
      deliveryFeeFcfa: deliveryFee,
      discountFcfa: discountAmount,
      promoCode: appliedPromo ? appliedPromo.code : null,
      totalAmountFcfa: totalAmount,
      notes: notes.trim() ? notes.trim().slice(0, 500) : null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const trackingPayload = {
      orderNumber,
      orderId,
      status: 'Commande reçue' as const,
      paymentStatus: 'En attente' as const,
      deliveryMode,
      city: city.trim().slice(0, 80),
      totalAmountFcfa: totalAmount,
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), orderPayload);
    batch.set(doc(db, 'orderTracking', orderNumber), trackingPayload);

    try {
      await batch.commit();
      const confirmed: Order = {
        id: orderId,
        ...orderPayload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      saveGuestOrderLocal(confirmed);
      setConfirmedOrder(confirmed);
      clearCart();
      showToast(`Commande ${orderNumber} confirmée !`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const waText = encodeURIComponent(
      `Bonjour Ino, je viens de passer la commande ${confirmedOrder.orderNumber} (${formatFcfa(confirmedOrder.totalAmountFcfa)}) à ${confirmedOrder.city}.`
    );
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="bg-white border border-black/10 p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-[#A6802E]">
            <CheckCircle2 className="w-8 h-8" />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] font-medium">
                Confirmation de commande
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417]">
                Merci {confirmedOrder.customerName} !
              </h1>
            </div>
          </div>

          <div className="bg-[#FAF0F2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-black/[0.06]">
            <div>
              <p className="text-xs text-[#141417]/65">Numéro unique de commande</p>
              <p className="font-mono text-xl font-semibold text-[#141417] mt-0.5 tabular-nums">
                {confirmedOrder.orderNumber}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-[#141417]/65">Statut actuel</p>
              <p className="text-sm font-semibold text-[#141417] mt-0.5">
                {confirmedOrder.status}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm border-y border-black/[0.08] py-5">
            <div>
              <p className="text-xs text-[#141417]/55">Livraison</p>
              <p className="font-medium mt-1">{confirmedOrder.deliveryMode}</p>
              <p className="text-[#141417]/75 mt-0.5">
                {confirmedOrder.city} — {confirmedOrder.address}
              </p>
              <p className="text-[#141417]/75 mt-0.5">{confirmedOrder.customerPhone}</p>
            </div>
            <div>
              <p className="text-xs text-[#141417]/55">Paiement & Total</p>
              <p className="font-medium mt-1">{confirmedOrder.paymentMethod}</p>
              <p className="text-lg font-bold text-[#141417] mt-1 tabular-nums">
                {formatFcfa(confirmedOrder.totalAmountFcfa)}
              </p>
              <p className="text-xs text-[#141417]/60 mt-0.5">
                Statut paiement : {confirmedOrder.paymentStatus}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#141417]/65">
              Articles commandés
            </p>
            {confirmedOrder.items.map((it) => (
              <div key={it.productId} className="flex items-center justify-between text-sm">
                <span>
                  {it.name} × {it.quantity}
                </span>
                <span className="font-medium tabular-nums">
                  {formatFcfa(it.priceFcfa * it.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate('mes-commandes')}
              className="px-6 py-3 bg-[#141417] text-white text-xs font-medium hover:bg-[#2A2A32]"
            >
              Suivre ma commande
            </button>
            <a
              href={`https://wa.me/237699001122?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 border border-[#141417] text-[#141417] text-xs font-medium hover:bg-[#FAF0F2]"
            >
              Confirmer sur WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                navigate('boutique');
              }}
              className="px-5 py-3 text-xs text-[#141417]/70 hover:text-[#141417]"
            >
              Continuer mes achats
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="pb-6 border-b border-black/[0.08] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            {route === 'panier' ? 'Récapitulatif' : 'Commande sécurisée'}
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
            {route === 'panier' ? 'Mon Panier' : 'Validation de commande'}
          </h1>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => navigate('panier')}
            className={`px-3.5 py-2 border ${
              route === 'panier' ? 'bg-[#141417] text-white border-[#141417]' : 'border-black/15'
            }`}
          >
            1. Panier
          </button>
          <button
            type="button"
            onClick={() => navigate('commander')}
            className={`px-3.5 py-2 border ${
              route === 'commander' ? 'bg-[#141417] text-white border-[#141417]' : 'border-black/15'
            }`}
          >
            2. Livraison & Paiement
          </button>
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="my-14 bg-white border border-black/[0.08] p-12 text-center space-y-4">
          <p className="font-display text-3xl text-[#141417]">Votre panier est vide</p>
          <p className="text-sm text-[#141417]/65">
            Ajoutez une ou plusieurs perruques pour passer votre commande.
          </p>
          <button
            type="button"
            onClick={() => navigate('boutique')}
            className="px-6 py-3 bg-[#141417] text-white text-xs font-medium"
          >
            Découvrir la boutique
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Cart table OR Checkout Form */}
          <div className="lg:col-span-7 space-y-6">
            {route === 'panier' ? (
              <div className="bg-white border border-black/[0.08] divide-y divide-black/[0.06]">
                {cart.map((item) => (
                  <div key={item.productId} className="p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-24 h-20 object-cover bg-[#FAF0F2] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h2 className="text-base font-semibold text-[#141417] truncate">
                        {item.name}
                      </h2>
                      <p className="text-xs text-[#141417]/60 mt-0.5">
                        {item.length} · {item.color}
                      </p>
                      <p className="text-sm font-medium text-[#141417] mt-1 tabular-nums">
                        {formatFcfa(item.priceFcfa)} / unité
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="inline-flex items-center border border-black/15">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                          className="w-9 h-9 flex items-center justify-center hover:bg-[#FAF0F2]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                          className="w-9 h-9 flex items-center justify-center hover:bg-[#FAF0F2]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label="Supprimer"
                        className="p-2 text-[#141417]/50 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <form
                id="checkout-form"
                onSubmit={handleSubmitOrder}
                className="bg-white border border-black/[0.08] p-6 sm:p-8 space-y-6"
              >
                <div className="bg-[#FAF0F2] px-4 py-3 text-xs text-[#141417]/80">
                  Commande sans compte activée — vous n’avez pas besoin de créer un compte pour valider votre achat.
                </div>

                {/* Client info */}
                <div className="space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#141417]">
                    1. Vos coordonnées
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                        Nom et prénom *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ex : Aminata Diallo"
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                        Téléphone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        minLength={6}
                        maxLength={32}
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+237 6XX XXX XXX"
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                      Adresse e-mail (optionnel)
                    </label>
                    <input
                      type="email"
                      maxLength={180}
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Pour recevoir le suivi par e-mail"
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
                    />
                  </div>
                </div>

                {/* Delivery */}
                <div className="space-y-4 pt-4 border-t border-black/[0.08]">
                  <h2 className="font-display text-2xl font-semibold text-[#141417]">
                    2. Livraison & Zone
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['Livraison à domicile', 'Retrait en boutique'] as DeliveryMode[]).map(
                      (mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setDeliveryMode(mode)}
                          className={`p-4 text-left border transition-colors ${
                            deliveryMode === mode
                              ? 'border-[#141417] bg-[#FAF0F2]'
                              : 'border-black/15 bg-white hover:border-black/30'
                          }`}
                        >
                          <p className="text-sm font-semibold text-[#141417]">{mode}</p>
                          <p className="text-xs text-[#141417]/65 mt-0.5">
                            {mode === 'Retrait en boutique'
                              ? 'Gratuit · Akwa, Douala'
                              : cartSubtotal >= 100000
                              ? 'Offerte dès 100 000 FCFA'
                              : `Tarif selon la ville`}
                          </p>
                        </button>
                      )
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                        Ville *
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
                      >
                        {deliveryZones.map((z) => (
                          <option key={z.id} value={z.city}>
                            {z.city} ({formatFcfa(z.feeFcfa)} · {z.estimatedDays})
                          </option>
                        ))}
                      </select>
                    </div>

                    {deliveryMode === 'Livraison à domicile' && (
                      <div>
                        <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                          Quartier & repère de livraison *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={240}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Ex : Bonapriso, Rue des Palmiers"
                          className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Payment */}
                <div className="space-y-4 pt-4 border-t border-black/[0.08]">
                  <h2 className="font-display text-2xl font-semibold text-[#141417]">
                    3. Mode de paiement
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={`p-3.5 text-left border transition-colors ${
                          paymentMethod === pm
                            ? 'border-[#141417] bg-[#FAF0F2]'
                            : 'border-black/15 bg-white hover:border-black/30'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#141417]">{pm}</p>
                        <p className="text-[11px] text-[#141417]/60 mt-0.5">
                          {pm === 'Paiement à la livraison'
                            ? 'Réglez en espèces à la réception'
                            : 'Vérifié et confirmé par notre service client'}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                      Instructions pour le livreur (optionnel)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Disponibilité horaire, précision sur la coiffure..."
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
                    />
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Order Summary */}
          <aside className="lg:col-span-5 bg-white border border-black/[0.08] p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Résumé de la commande
            </h2>

            <div className="space-y-2.5 text-sm border-b border-black/[0.08] pb-5">
              {cart.map((it) => (
                <div key={it.productId} className="flex justify-between gap-3">
                  <span className="text-[#141417]/75 truncate">
                    {it.name} × {it.quantity}
                  </span>
                  <span className="font-medium tabular-nums shrink-0">
                    {formatFcfa(it.priceFcfa * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo code */}
            <form onSubmit={handleApplyPromo} className="space-y-2">
              <label className="block text-xs font-semibold text-[#141417]/75">
                Code de réduction
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Ex : INO10"
                  className="flex-1 px-3 py-2 bg-[#FAF8F8] border border-black/15 text-sm uppercase"
                />
                <button
                  type="submit"
                  className="px-4 py-2 border border-[#141417] text-xs font-semibold hover:bg-[#FAF0F2]"
                >
                  Appliquer
                </button>
              </div>
              {promoFeedback && (
                <p className="text-xs text-[#A6802E]">{promoFeedback}</p>
              )}
              {appliedPromo && (
                <div className="flex items-center justify-between text-xs text-[#141417]/70 pt-1">
                  <span>Code actif : {appliedPromo.code}</span>
                  <button
                    type="button"
                    onClick={clearPromoCode}
                    className="underline hover:text-red-700"
                  >
                    Retirer
                  </button>
                </div>
              )}
            </form>

            {/* Totals */}
            <div className="space-y-2.5 text-sm border-t border-black/[0.08] pt-5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#141417]/70">Sous-total</span>
                <span>{formatFcfa(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#A6802E]">
                  <span>Réduction ({appliedPromo?.code})</span>
                  <span>- {formatFcfa(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#141417]/70">
                  Livraison ({deliveryMode === 'Retrait en boutique' ? 'Retrait' : city})
                </span>
                <span>{deliveryFee === 0 ? 'Gratuite' : formatFcfa(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#141417] pt-3 border-t border-black/[0.08]">
                <span>Total à payer</span>
                <span>{formatFcfa(totalAmount)}</span>
              </div>
            </div>

            {route === 'panier' ? (
              <button
                type="button"
                onClick={() => navigate('commander')}
                className="w-full py-3.5 bg-[#141417] text-white text-sm font-medium hover:bg-[#2A2A32] transition-colors"
              >
                Passer à la validation de commande
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full py-3.5 bg-[#141417] text-white text-sm font-medium hover:bg-[#2A2A32] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Enregistrement en cours...' : 'Confirmer ma commande'}
              </button>
            )}

            <p className="text-xs text-[#141417]/55 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#A6802E] shrink-0" />
              <span>Données protégées · Numéro de suivi généré instantanément.</span>
            </p>
          </aside>
        </div>
      )}
    </div>
  );
};
