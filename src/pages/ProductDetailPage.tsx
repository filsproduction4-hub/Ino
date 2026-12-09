import React, { useMemo, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { formatFcfa, generateSafeId } from '../utils/format';

export const ProductDetailPage: React.FC = () => {
  const {
    products,
    selectedProductId,
    navigate,
    addToCart,
    favorites,
    toggleFavorite,
    approvedReviews,
    user,
    userProfile,
    loginWithGoogle,
    showToast,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0],
    [products, selectedProductId]
  );

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [qty, setQty] = useState(1);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 text-center">
        <p className="font-display text-3xl">Produit introuvable</p>
        <button
          type="button"
          onClick={() => navigate('boutique')}
          className="mt-4 px-6 py-3 bg-[#141417] text-white text-sm"
        >
          Retour à la boutique
        </button>
      </div>
    );
  }

  const productReviews = approvedReviews.filter((r) => r.productId === product.id);
  const isFav = favorites.includes(product.id);
  const hasPromo =
    typeof product.promoPriceFcfa === 'number' &&
    product.promoPriceFcfa > 0 &&
    product.promoPriceFcfa < product.priceFcfa;
  const displayPrice = hasPromo ? product.promoPriceFcfa! : product.priceFcfa;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanComment = comment.trim();
    if (cleanComment.length < 5) {
      showToast('Votre commentaire doit contenir au moins 5 caractères.');
      return;
    }

    setSubmittingReview(true);
    const reviewId = generateSafeId('rev');
    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        productId: product.id,
        authorUid: user.uid,
        authorName: (userProfile?.displayName || user.displayName || 'Cliente Ino').slice(0, 80),
        rating,
        comment: cleanComment.slice(0, 1000),
        photoUrl: photoUrl.trim() ? photoUrl.trim().slice(0, 500) : null,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setComment('');
      setPhotoUrl('');
      setRating(5);
      showToast('Merci ! Votre avis a été transmis pour modération.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <button
        type="button"
        onClick={() => navigate('boutique')}
        className="text-xs font-medium text-[#141417]/70 hover:text-[#141417] inline-flex items-center gap-1.5 mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour à la boutique</span>
      </button>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sticky Image Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] bg-[#FAF0F2] border border-black/[0.08] overflow-hidden">
            <img
              src={product.images[activeImgIdx] || product.images[0]}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImgIdx(i)}
                  className={`w-24 h-20 border overflow-hidden shrink-0 ${
                    activeImgIdx === i ? 'border-[#C9A24D] ring-1 ring-[#C9A24D]' : 'border-black/10'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} vue ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase & Characteristics Module */}
        <div className="lg:col-span-5 bg-white border border-black/[0.08] p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs text-[#141417]/60">
              <span>{product.category}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{product.stock > 0 ? `En stock (${product.stock})` : 'Rupture de stock'}</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417] mt-2 leading-tight">
              {product.name}
            </h1>
          </div>

          <div className="flex items-baseline gap-3 tabular-nums pb-5 border-b border-black/[0.08]">
            <span className="text-2xl font-bold text-[#141417]">
              {formatFcfa(displayPrice)}
            </span>
            {hasPromo && (
              <span className="text-base text-[#141417]/45 line-through">
                {formatFcfa(product.priceFcfa)}
              </span>
            )}
          </div>

          <p className="text-sm text-[#141417]/80 leading-relaxed">
            {product.description}
          </p>

          {/* Specs Grid */}
          <dl className="grid grid-cols-2 gap-4 py-4 border-y border-black/[0.08] text-sm">
            <div>
              <dt className="text-xs text-[#141417]/55">Longueur</dt>
              <dd className="font-medium text-[#141417] mt-0.5">{product.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#141417]/55">Couleur</dt>
              <dd className="font-medium text-[#141417] mt-0.5">{product.color}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-[#141417]/55">Type de cheveux</dt>
              <dd className="font-medium text-[#141417] mt-0.5">{product.hairType}</dd>
            </div>
          </dl>

          {/* Quantity & Actions */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-black/15 h-12">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Diminuer la quantité"
                  className="w-11 h-full flex items-center justify-center hover:bg-[#FAF0F2]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-medium tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Augmenter la quantité"
                  className="w-11 h-full flex items-center justify-center hover:bg-[#FAF0F2]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, qty)}
                className="flex-1 h-12 bg-[#141417] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2A2A32] disabled:bg-black/20 disabled:cursor-not-allowed transition-colors"
              >
                <ShoppingBag className="w-4 h-4 text-[#C9A24D]" />
                <span>{product.stock > 0 ? 'Ajouter au panier' : 'Rupture de stock'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                aria-label="Ajouter aux favoris"
                className="w-12 h-12 border border-black/15 flex items-center justify-center hover:border-[#C9A24D]"
              >
                <Heart
                  className="w-5 h-5"
                  fill={isFav ? '#C9A24D' : 'none'}
                  stroke={isFav ? '#C9A24D' : 'currentColor'}
                />
              </button>
            </div>

            {product.stock > 0 && (
              <button
                type="button"
                onClick={() => {
                  addToCart(product, qty);
                  navigate('commander');
                }}
                className="w-full h-11 border border-[#141417] text-[#141417] text-xs font-semibold uppercase tracking-wider hover:bg-[#FAF0F2] transition-colors"
              >
                Commander immédiatement
              </button>
            )}
          </div>

          {/* Characteristics */}
          {product.characteristics.length > 0 && (
            <div className="pt-4 border-t border-black/[0.08]">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#141417]/75 mb-3">
                Caractéristiques techniques
              </h2>
              <ul className="space-y-2">
                {product.characteristics.map((c, idx) => (
                  <li key={idx} className="text-sm text-[#141417]/80 flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#A6802E] shrink-0 mt-0.5" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Reviews & Comments Section */}
      <section className="mt-16 pt-12 border-t border-black/[0.08] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="font-display text-3xl font-semibold text-[#141417]">
            Avis des clientes ({productReviews.length})
          </h2>

          {productReviews.length === 0 ? (
            <p className="text-sm text-[#141417]/65">
              Aucun avis publié pour ce modèle pour le moment. Soyez la première à partager votre expérience !
            </p>
          ) : (
            <div className="space-y-4">
              {productReviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-black/[0.08] p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#141417]">{rev.authorName}</span>
                    <div className="flex items-center gap-0.5 text-[#C9A24D]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5"
                          fill={i < rev.rating ? '#C9A24D' : 'none'}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#141417]/80 leading-relaxed">{rev.comment}</p>
                  {rev.photoUrl && (
                    <img
                      src={rev.photoUrl}
                      alt={`Photo client pour ${product.name}`}
                      referrerPolicy="no-referrer"
                      className="w-24 h-24 object-cover border border-black/10 mt-2"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-black/[0.08] p-6">
          <h3 className="font-display text-2xl font-semibold text-[#141417]">
            Laisser un avis
          </h3>
          <p className="text-xs text-[#141417]/65 mt-1 mb-5">
            Les avis sont vérifiés par notre équipe avant publication.
          </p>

          {!user ? (
            <div className="space-y-4">
              <p className="text-sm text-[#141417]/75">
                Connectez-vous gratuitement pour noter ce produit et publier votre commentaire.
              </p>
              <button
                type="button"
                onClick={loginWithGoogle}
                className="px-5 py-2.5 bg-[#141417] text-white text-xs font-medium hover:bg-[#2A2A32]"
              >
                Se connecter avec Google
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#141417]/75 mb-2">
                  Note sur 5
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`Noter ${n} sur 5`}
                      className="p-1"
                    >
                      <Star
                        className="w-5 h-5 text-[#C9A24D]"
                        fill={n <= rating ? '#C9A24D' : 'none'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                  Votre commentaire
                </label>
                <textarea
                  required
                  minLength={5}
                  maxLength={1000}
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Qualité de la dentelle, douceur, tenue..."
                  className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                  Photo du produit reçu (URL optionnelle)
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 bg-[#141417] text-white text-xs font-medium hover:bg-[#2A2A32] disabled:opacity-50"
              >
                {submittingReview ? 'Envoi en cours...' : 'Envoyer mon avis'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
