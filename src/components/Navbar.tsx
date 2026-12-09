import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PageRoute } from '../types/store';

export const Navbar: React.FC = () => {
  const {
    route,
    navigate,
    cartCount,
    setCartDrawerOpen,
    user,
    isAdmin,
  } = useStore();
  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (r: PageRoute) => {
    setMobileMenuOpen(false);
    navigate(r, r === 'boutique' ? { category: 'Toutes' } : undefined);
  };

  return (
    <>
      {/* Slim dismissible top promo strip <= 36px */}
      {bannerVisible && (
        <div className="bg-[#141417] text-white text-xs px-4 h-9 flex items-center justify-between border-b border-white/10">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4">
            <p className="truncate text-white/90">
              Livraison offerte dès 100 000 FCFA · Code privilège :{' '}
              <span className="text-[#C9A24D] font-medium">INO10</span>
            </p>
            <div className="hidden md:flex items-center gap-5 shrink-0 text-white/80">
              <button
                type="button"
                onClick={() => handleNav('mes-commandes')}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Suivi commande
              </button>
              <button
                type="button"
                onClick={() => handleNav('mes-favoris')}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Favoris
              </button>
              <button
                type="button"
                onClick={() => handleNav(user ? 'mon-compte' : 'connexion')}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {user ? 'Mon compte' : 'Connexion'}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className="text-[#C9A24D] hover:text-white font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Admin
                </button>
              )}
              <button
                type="button"
                onClick={() => setBannerVisible(false)}
                aria-label="Fermer la bannière"
                className="text-white/60 hover:text-white ml-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-black/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNav('accueil')}
            className="font-display text-3xl font-bold tracking-tight text-[#141417] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24D]"
          >
            Ino
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#141417]/75"
          >
            {(
              [
                ['accueil', 'Accueil'],
                ['boutique', 'Boutique'],
                ['categories', 'Catégories'],
                ['nouveautes', 'Nouveautés'],
                ['promotions', 'Promotions'],
              ] as const
            ).map(([r, label]) => (
              <button
                key={r}
                type="button"
                onClick={() => handleNav(r)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  route === r
                    ? 'text-[#141417] border-[#C9A24D]'
                    : 'border-transparent hover:text-[#141417] hover:border-black/20'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary action + mobile menu trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="px-4 py-2 min-h-[40px] bg-[#141417] text-white text-xs font-medium inline-flex items-center gap-2 hover:bg-[#2A2A32] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-[#C9A24D]" />
              <span className="tabular-nums">Panier ({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              className="md:hidden w-11 h-11 flex items-center justify-center border border-black/10 text-[#141417]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-black/10 px-6 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm font-medium">
              <button type="button" onClick={() => handleNav('accueil')} className="text-left py-2">
                Accueil
              </button>
              <button type="button" onClick={() => handleNav('boutique')} className="text-left py-2">
                Boutique
              </button>
              <button type="button" onClick={() => handleNav('categories')} className="text-left py-2">
                Catégories
              </button>
              <button type="button" onClick={() => handleNav('nouveautes')} className="text-left py-2">
                Nouveautés
              </button>
              <button type="button" onClick={() => handleNav('promotions')} className="text-left py-2">
                Promotions
              </button>
              <button type="button" onClick={() => handleNav('panier')} className="text-left py-2">
                Mon panier
              </button>
              <button type="button" onClick={() => handleNav('mes-favoris')} className="text-left py-2">
                Mes favoris
              </button>
              <button type="button" onClick={() => handleNav('mes-commandes')} className="text-left py-2">
                Mes commandes
              </button>
              <button
                type="button"
                onClick={() => handleNav(user ? 'mon-compte' : 'connexion')}
                className="text-left py-2"
              >
                {user ? 'Mon compte' : 'Connexion'}
              </button>
              <button type="button" onClick={() => handleNav('contact')} className="text-left py-2">
                Contact
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className="text-left py-2 text-[#A6802E] font-semibold"
                >
                  Espace Admin
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
};
