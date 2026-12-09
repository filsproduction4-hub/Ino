import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatFcfa } from '../utils/format';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    cartSubtotal,
    navigate,
  } = useStore();

  if (!cartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={() => setCartDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside
        aria-label="Panier d'achat"
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-black/10"
      >
        <div className="px-6 py-5 border-b border-black/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C9A24D]" />
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Votre Panier
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Fermer le panier"
            className="w-10 h-10 flex items-center justify-center text-[#141417]/70 hover:text-[#141417]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-display text-2xl text-[#141417]">
                Votre panier est vide
              </p>
              <p className="text-sm text-[#141417]/65">
                Explorez nos perruques naturelles, lace frontales et coupes bob.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('boutique');
                }}
                className="px-6 py-3 bg-[#141417] text-white text-sm font-medium hover:bg-[#2A2A32]"
              >
                Découvrir la boutique
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="flex gap-4 pb-5 border-b border-black/[0.06]"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-cover bg-[#FAF0F2] shrink-0 border border-black/5"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-[#141417] truncate">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#141417]/60 mt-0.5">
                    {item.length} · {item.color}
                  </p>
                  <p className="text-sm font-semibold text-[#141417] mt-1.5 tabular-nums">
                    {formatFcfa(item.priceFcfa * item.quantity)}
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-black/15">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                        aria-label="Diminuer la quantité"
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#FAF0F2]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                        aria-label="Augmenter la quantité"
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#FAF0F2]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Supprimer ${item.name}`}
                      className="text-xs text-[#141417]/55 hover:text-red-700 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Retirer</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-black/10 bg-[#FAF8F8] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#141417]/75">Sous-total estimé</span>
              <span className="font-semibold text-base text-[#141417] tabular-nums">
                {formatFcfa(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#141417]/60">
              {cartSubtotal >= 100000
                ? 'Livraison à domicile offerte sur cette commande.'
                : 'Livraison offerte dès 100 000 FCFA d’achat.'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('panier');
                }}
                className="py-3 px-4 border border-[#141417] text-[#141417] text-xs font-medium hover:bg-black/5 transition-colors"
              >
                Voir le panier
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('commander');
                }}
                className="py-3 px-4 bg-[#141417] text-white text-xs font-medium hover:bg-[#2A2A32] transition-colors"
              >
                Commander
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
