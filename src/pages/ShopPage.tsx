import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { WIG_CATEGORIES, WigCategory } from '../types/store';
import { formatFcfa } from '../utils/format';

export const ShopPage: React.FC = () => {
  const {
    route,
    products,
    selectedCategory,
    searchQuery,
    setSearchQuery,
    navigate,
  } = useStore();

  const [categoryFilter, setCategoryFilter] = useState<WigCategory | 'Toutes'>(
    selectedCategory
  );
  const [lengthFilter, setLengthFilter] = useState<string>('Toutes');
  const [colorFilter, setColorFilter] = useState<string>('Toutes');
  const [hairTypeFilter, setHairTypeFilter] = useState<string>('Tous');
  const [maxPrice, setMaxPrice] = useState<number>(250000);
  const [onlyNew, setOnlyNew] = useState<boolean>(route === 'nouveautes');
  const [onlyPromo, setOnlyPromo] = useState<boolean>(route === 'promotions');
  const [sortBy, setSortBy] = useState<'popular' | 'new' | 'price-asc' | 'price-desc'>('popular');
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false);

  // Sync route presets cleanly
  React.useEffect(() => {
    if (route === 'nouveautes') {
      setOnlyNew(true);
      setOnlyPromo(false);
    } else if (route === 'promotions') {
      setOnlyPromo(true);
      setOnlyNew(false);
    } else if (route === 'boutique') {
      setCategoryFilter(selectedCategory);
      setOnlyNew(false);
      setOnlyPromo(false);
    }
  }, [route, selectedCategory]);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const uniqueLengths = useMemo(
    () => Array.from(new Set(activeProducts.map((p) => p.length))),
    [activeProducts]
  );
  const uniqueColors = useMemo(
    () => Array.from(new Set(activeProducts.map((p) => p.color))),
    [activeProducts]
  );
  const uniqueHairTypes = useMemo(
    () => Array.from(new Set(activeProducts.map((p) => p.hairType))),
    [activeProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeProducts.filter((p) => {
      const effectivePrice =
        p.promoPriceFcfa && p.promoPriceFcfa < p.priceFcfa
          ? p.promoPriceFcfa
          : p.priceFcfa;

      if (q && !`${p.name} ${p.description} ${p.category} ${p.color}`.toLowerCase().includes(q)) {
        return false;
      }
      if (categoryFilter !== 'Toutes' && p.category !== categoryFilter) return false;
      if (lengthFilter !== 'Toutes' && p.length !== lengthFilter) return false;
      if (colorFilter !== 'Toutes' && p.color !== colorFilter) return false;
      if (hairTypeFilter !== 'Tous' && p.hairType !== hairTypeFilter) return false;
      if (effectivePrice > maxPrice) return false;
      if (onlyNew && !p.isNew) return false;
      if (
        onlyPromo &&
        !(typeof p.promoPriceFcfa === 'number' && p.promoPriceFcfa > 0 && p.promoPriceFcfa < p.priceFcfa)
      ) {
        return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      const pa = a.promoPriceFcfa && a.promoPriceFcfa < a.priceFcfa ? a.promoPriceFcfa : a.priceFcfa;
      const pb = b.promoPriceFcfa && b.promoPriceFcfa < b.priceFcfa ? b.promoPriceFcfa : b.priceFcfa;
      if (sortBy === 'price-asc') return pa - pb;
      if (sortBy === 'price-desc') return pb - pa;
      if (sortBy === 'new') return Number(b.isNew) - Number(a.isNew);
      return b.salesCount - a.salesCount;
    });
  }, [
    activeProducts,
    categoryFilter,
    colorFilter,
    hairTypeFilter,
    lengthFilter,
    maxPrice,
    onlyNew,
    onlyPromo,
    searchQuery,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('Toutes');
    setLengthFilter('Toutes');
    setColorFilter('Toutes');
    setHairTypeFilter('Tous');
    setMaxPrice(250000);
    setOnlyNew(false);
    setOnlyPromo(false);
    setSortBy('popular');
  };

  if (route === 'categories') {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="max-w-2xl mb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            Collections Ino
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
            Toutes nos catégories de perruques
          </h1>
          <p className="text-sm text-[#141417]/70 mt-2">
            Choisissez une catégorie pour explorer instantanément les modèles correspondants dans notre boutique.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {WIG_CATEGORIES.map((cat, idx) => {
            const items = activeProducts.filter((p) => p.category === cat);
            const cover = items[0]?.images[0];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  navigate('boutique', { category: cat });
                }}
                className="group text-left bg-white border border-black/[0.08] overflow-hidden flex flex-col hover:border-[#C9A24D] transition-colors"
              >
                <div className="aspect-[16/9] bg-[#FAF0F2] overflow-hidden relative">
                  {cover ? (
                    <img
                      src={cover}
                      alt={cat}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-display text-2xl text-[#141417]/60">
                      Ino
                    </div>
                  )}
                </div>
                <div className="p-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#141417]/50 tabular-nums">
                      0{idx + 1} · {items.length} modèle{items.length > 1 ? 's' : ''}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#141417] mt-0.5 group-hover:text-[#A6802E]">
                      {cat}
                    </h2>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#141417]/50 group-hover:text-[#A6802E]" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const pageTitle =
    route === 'nouveautes'
      ? 'Nouveautés'
      : route === 'promotions'
      ? 'Promotions & Offres'
      : 'Boutique Ino';

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-black/[0.08]">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            Catalogue en ligne · Prix en FCFA
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
            {pageTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#141417]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par nom, couleur..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
            />
          </div>

          <select
            aria-label="Trier les produits"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3.5 py-2.5 bg-white border border-black/15 text-sm focus:outline-none focus:border-[#C9A24D]"
          >
            <option value="popular">Plus vendus</option>
            <option value="new">Nouveautés</option>
            <option value="price-asc">Prix croissant</option>
            <option value="price-desc">Prix décroissant</option>
          </select>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="lg:hidden px-4 py-2.5 border border-black/15 bg-white text-sm font-medium inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filtres</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Filters Sidebar + Products */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside
          className={`lg:col-span-3 bg-white border border-black/[0.08] p-6 space-y-6 ${
            filtersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#141417]">
              Filtres
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-[#A6802E] hover:underline inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Réinitialiser</span>
            </button>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-[#141417]/75 mb-2">
              Catégorie
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as WigCategory | 'Toutes')}
              className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/10 text-sm"
            >
              <option value="Toutes">Toutes les catégories</option>
              {WIG_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Price Max */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-[#141417]/75">Budget maximum</span>
              <span className="font-medium text-[#141417] tabular-nums">
                {formatFcfa(maxPrice)}
              </span>
            </div>
            <input
              type="range"
              min={30000}
              max={250000}
              step={5000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#141417]"
            />
          </div>

          {/* Length */}
          <div>
            <label className="block text-xs font-semibold text-[#141417]/75 mb-2">
              Longueur
            </label>
            <select
              value={lengthFilter}
              onChange={(e) => setLengthFilter(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/10 text-sm"
            >
              <option value="Toutes">Toutes les longueurs</option>
              {uniqueLengths.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {/* Color */}
          <div>
            <label className="block text-xs font-semibold text-[#141417]/75 mb-2">
              Couleur
            </label>
            <select
              value={colorFilter}
              onChange={(e) => setColorFilter(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/10 text-sm"
            >
              <option value="Toutes">Toutes les couleurs</option>
              {uniqueColors.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Hair Type */}
          <div>
            <label className="block text-xs font-semibold text-[#141417]/75 mb-2">
              Type de cheveux
            </label>
            <select
              value={hairTypeFilter}
              onChange={(e) => setHairTypeFilter(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F8] border border-black/10 text-sm"
            >
              <option value="Tous">Tous types de cheveux</option>
              {uniqueHairTypes.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          {/* Flags */}
          <div className="space-y-2.5 pt-2 border-t border-black/[0.06]">
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={onlyNew}
                onChange={(e) => setOnlyNew(e.target.checked)}
                className="accent-[#141417] w-4 h-4"
              />
              <span>Nouveautés uniquement</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={onlyPromo}
                onChange={(e) => setOnlyPromo(e.target.checked)}
                className="accent-[#141417] w-4 h-4"
              />
              <span>En promotion uniquement</span>
            </label>
          </div>
        </aside>

        <div className="lg:col-span-9">
          <div className="mb-5 flex items-center justify-between text-xs text-[#141417]/60 tabular-nums">
            <span>
              {filteredProducts.length} perruque{filteredProducts.length > 1 ? 's' : ''} trouvée{filteredProducts.length > 1 ? 's' : ''}
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-black/[0.08] p-12 text-center space-y-4">
              <p className="font-display text-2xl text-[#141417]">
                Aucun modèle ne correspond à ces critères
              </p>
              <p className="text-sm text-[#141417]/65">
                Essayez d’élargir votre budget ou de réinitialiser les filtres.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-2.5 bg-[#141417] text-white text-xs font-medium"
              >
                Tout afficher
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
