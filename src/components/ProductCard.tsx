import React, { useState } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { formatFcfa } from '../utils/format';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { navigate, addToCart, favorites, toggleFavorite } = useStore();
  const [imgError, setImgError] = useState(false);

  const isFav = favorites.includes(product.id);
  const hasPromo =
    typeof product.promoPriceFcfa === 'number' &&
    product.promoPriceFcfa > 0 &&
    product.promoPriceFcfa < product.priceFcfa;
  const displayPrice = hasPromo ? product.promoPriceFcfa! : product.priceFcfa;

  return (
    <article className="group bg-white border border-black/[0.08] flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(20,20,23,0.06)]">
      {/* Image Container (4:3 uniform aspect ratio) */}
      <div className="relative aspect-[4/3] w-full bg-[#FAF0F2] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate('produit', { productId: product.id })}
          className="block w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]"
          aria-label={`Voir les détails de ${product.name}`}
        >
          {!imgError && product.images[0] ? (
            <img
              src={product.images[0]}
              alt={`${product.name} — ${product.category}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#FAF0F2] via-[#F4DCE0]/50 to-[#FAF8F8] text-center">
              <span className="font-display text-2xl text-[#141417] font-semibold">
                Ino
              </span>
              <span className="text-xs text-[#141417]/70 mt-1">
                {product.name}
              </span>
            </div>
          )}
        </button>

        {/* Single subtle text indicator (max 1, no badge spam) */}
        {product.stock <= 0 ? (
          <span className="absolute top-3 left-3 bg-[#141417] text-white text-[11px] font-medium px-2.5 py-1 tracking-wide">
            Rupture de stock
          </span>
        ) : hasPromo ? (
          <span className="absolute top-3 left-3 bg-[#C9A24D] text-white text-[11px] font-medium px-2.5 py-1 tracking-wide">
            Promotion
          </span>
        ) : product.isNew ? (
          <span className="absolute top-3 left-3 bg-white/95 text-[#141417] border border-black/10 text-[11px] font-medium px-2.5 py-1 tracking-wide">
            Nouveauté
          </span>
        ) : null}

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className="absolute top-3 right-3 w-10 h-10 bg-white/95 border border-black/10 flex items-center justify-center text-[#141417] hover:text-[#A6802E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]"
        >
          <Heart
            className="w-4 h-4"
            fill={isFav ? '#C9A24D' : 'none'}
            stroke={isFav ? '#C9A24D' : 'currentColor'}
          />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          {/* Unboxed metadata with typographic separators */}
          <p className="text-xs text-[#141417]/60 truncate">
            <span>{product.category}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{product.length}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{product.stock > 0 ? 'En stock' : 'Épuisé'}</span>
          </p>

          <button
            type="button"
            onClick={() => navigate('produit', { productId: product.id })}
            className="mt-1.5 text-left block w-full group-hover:text-[#A6802E] transition-colors"
          >
            <h3 className="font-sans text-base font-semibold text-[#141417] leading-snug line-clamp-1">
              {product.name}
            </h3>
          </button>

          <p className="mt-1 text-xs text-[#141417]/65 line-clamp-1">
            {product.color} · {product.hairType}
          </p>
        </div>

        <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between gap-3">
          <div className="tabular-nums">
            <p className="text-[15px] font-semibold text-[#141417]">
              {formatFcfa(displayPrice)}
            </p>
            {hasPromo && (
              <p className="text-xs text-[#141417]/45 line-through">
                {formatFcfa(product.priceFcfa)}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1)}
            className="px-3.5 py-2.5 min-h-[40px] bg-[#141417] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#2A2A32] disabled:bg-black/20 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.stock > 0 ? 'Ajouter' : 'Épuisé'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
