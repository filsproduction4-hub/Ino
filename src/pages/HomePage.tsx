import React, { useMemo, useState } from 'react';
import { ArrowRight, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { HERO_BANNER_IMAGE, STUDIO_IMAGES } from '../data/seedCatalog';
import { WigCategory } from '../types/store';

const QUICK_CATEGORIES: (WigCategory | 'Toutes')[] = [
  'Toutes',
  'Lace frontal',
  'Perruques bob',
  'Perruques bouclées',
  'Perruques colorées',
  'Perruques courtes',
];

export const HomePage: React.FC = () => {
  const { products, approvedReviews, navigate } = useStore();
  const [activeTab, setActiveTab] = useState<WigCategory | 'Toutes'>('Toutes');

  const popularProducts = useMemo(() => {
    const filtered =
      activeTab === 'Toutes'
        ? products
        : products.filter((p) => p.category === activeTab);
    return [...filtered]
      .filter((p) => p.active)
      .sort((a, b) => b.salesCount - a.salesCount)
      .slice(0, 6);
  }, [activeTab, products]);

  const promoAndNew = useMemo(() => {
    return products
      .filter(
        (p) =>
          p.active &&
          (p.isNew ||
            (typeof p.promoPriceFcfa === 'number' &&
              p.promoPriceFcfa > 0 &&
              p.promoPriceFcfa < p.priceFcfa))
      )
      .slice(0, 3);
  }, [products]);

  return (
    <div>
      {/* 1. Storefront Hero */}
      <section className="relative bg-[#141417] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[540px]">
          <div className="lg:col-span-5 px-6 sm:px-10 py-14 lg:py-20 flex flex-col justify-center relative z-10">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C9A24D] font-medium mb-4">
              Maison Ino · Haute Coiffure Capillaire
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.08] tracking-tight text-balance">
              L’élégance d’une chevelure naturelle, sans compromis.
            </h1>
            <p className="mt-5 text-sm sm:text-base text-white/75 leading-relaxed max-w-md">
              Perruques naturelles 100% vierges, dentelles HD invisibles et coupes bob prêtes à poser. Commandez en ligne en FCFA, avec paiement à la livraison ou Mobile Money.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('boutique', { category: 'Toutes' })}
                className="px-6 py-3.5 bg-[#C9A24D] text-[#141417] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#d8b463] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Découvrir la boutique</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('promotions')}
                className="px-5 py-3.5 border border-white/25 text-white text-sm font-medium hover:border-[#F4DCE0] hover:text-[#F4DCE0] transition-colors whitespace-nowrap shrink-0"
              >
                Offres & Promotions
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[320px] lg:min-h-[540px]">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Collection de perruques de luxe Ino"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:absolute lg:inset-0 object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#141417] via-[#141417]/30 to-transparent lg:block hidden" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141417]/70 via-transparent to-transparent lg:hidden" />
          </div>
        </div>
      </section>

      {/* 2. Produits Populaires & Catégories */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
              Sélection Ino
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417] mt-1">
              Modèles les plus demandés
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {QUICK_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveTab(cat)}
                className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  activeTab === cat
                    ? 'bg-[#141417] text-white border-[#141417]'
                    : 'bg-white text-[#141417]/75 border-black/10 hover:border-black/30'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {popularProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 flex items-center justify-between border-t border-black/[0.08] pt-6">
          <p className="text-sm text-[#141417]/65">
            Plus de 10 catégories : naturelles, synthétiques, lace frontal, closure, bob, longues, bouclées, colorées.
          </p>
          <button
            type="button"
            onClick={() => navigate('categories')}
            className="text-sm font-semibold text-[#141417] hover:text-[#A6802E] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Explorer toutes les catégories</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 3. Nouveautés & Promotions */}
      <section className="bg-[#FAF0F2] border-y border-black/[0.06] py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
                Nouveautés & Privilèges
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417] mt-1">
                Nouvelles arrivées & offres du moment
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('nouveautes')}
                className="text-xs font-semibold uppercase tracking-wider text-[#141417] border-b border-[#141417] pb-0.5 hover:text-[#A6802E] hover:border-[#A6802E]"
              >
                Voir les nouveautés
              </button>
              <button
                type="button"
                onClick={() => navigate('promotions')}
                className="text-xs font-semibold uppercase tracking-wider text-[#A6802E] border-b border-[#A6802E] pb-0.5 hover:text-[#141417] hover:border-[#141417]"
              >
                Voir les promotions
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {promoAndNew.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Engagements Maison Ino & Avis Clientes */}
      <section className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            La Promesse Ino
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417] text-balance">
            Qualité vérifiée, commande fluide et livraison suivie
          </h2>
          <p className="text-sm text-[#141417]/75 leading-relaxed">
            Chaque perruque est inspectée avant expédition : densité contrôlée, dentelle HD souple et bonnet ajustable sans colle. Commandez avec ou sans compte client en toute sérénité.
          </p>

          <div className="space-y-4 pt-2 border-t border-black/[0.08]">
            <div className="flex items-start gap-3">
              <Truck className="w-5 h-5 text-[#A6802E] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#141417]">Livraison à domicile ou retrait boutique</p>
                <p className="text-xs text-[#141417]/65 mt-0.5">
                  Suivi en temps réel en 7 étapes de la réception jusqu’à votre porte.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#A6802E] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#141417]">Paiements flexibles & sécurisés</p>
                <p className="text-xs text-[#141417]/65 mt-0.5">
                  Paiement à la livraison, MTN Mobile Money ou Airtel Money.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-[#A6802E] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#141417]">Conseil personnalisé WhatsApp</p>
                <p className="text-xs text-[#141417]/65 mt-0.5">
                  Besoin d’aide pour choisir votre longueur ou nuance ? Notre équipe répond en direct.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between border-b border-black/[0.08] pb-3">
            <h3 className="font-display text-2xl font-semibold text-[#141417]">
              Avis vérifiés de nos clientes
            </h3>
            <span className="text-xs text-[#141417]/60 tabular-nums">
              Note moyenne : 4,9 / 5
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {approvedReviews.slice(0, 4).map((rev) => (
              <div
                key={rev.id}
                className="bg-white border border-black/[0.08] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#C9A24D] mb-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5"
                        fill={i < rev.rating ? '#C9A24D' : 'none'}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#141417]/80 leading-relaxed">
                    « {rev.comment} »
                  </p>
                </div>
                <p className="text-xs font-semibold text-[#141417]">
                  {rev.authorName} · <span className="font-normal text-[#141417]/55">Achat vérifié</span>
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-black/[0.08] p-5 flex flex-col sm:flex-row items-center gap-5">
            <img
              src={STUDIO_IMAGES.coloredHoneyBlonde}
              alt="Atelier de coiffure Ino"
              referrerPolicy="no-referrer"
              className="w-24 h-20 object-cover shrink-0 bg-[#FAF0F2]"
            />
            <div className="flex-1 text-center sm:text-left">
              <p className="text-sm font-semibold text-[#141417]">
                Prête à trouver votre prochaine perruque signature ?
              </p>
              <p className="text-xs text-[#141417]/65 mt-1">
                Filtrez par longueur, couleur, type de cheveux ou budget en FCFA.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('boutique')}
              className="px-5 py-2.5 bg-[#141417] text-white text-xs font-medium hover:bg-[#2A2A32] whitespace-nowrap shrink-0"
            >
              Ouvrir le catalogue
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
