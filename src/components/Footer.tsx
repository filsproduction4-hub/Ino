import React from 'react';
import { useStore } from '../context/StoreContext';
import { PageRoute } from '../types/store';

export const Footer: React.FC = () => {
  const { navigate, user, isAdmin } = useStore();

  const linkBtn = (r: PageRoute, label: string) => (
    <button
      type="button"
      onClick={() => navigate(r)}
      className="text-sm text-white/70 hover:text-[#C9A24D] transition-colors text-left block"
    >
      {label}
    </button>
  );

  return (
    <footer className="bg-[#141417] text-white border-t border-white/10 mt-20">
      <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <p className="font-display text-3xl font-bold text-white">Ino</p>
          <p className="mt-3 text-sm text-white/70 leading-relaxed max-w-xs">
            Maison spécialisée dans les perruques naturelles, lace frontales HD et coupes sur mesure. Élégance, confort sans colle et livraison suivie.
          </p>
          <p className="mt-4 text-xs text-[#C9A24D]">
            Tél : +237 6 99 00 11 22 · contact@ino-perruques.com
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#C9A24D] font-medium mb-3">
            Boutique
          </p>
          {linkBtn('accueil', 'Accueil')}
          {linkBtn('boutique', 'Toutes les perruques')}
          {linkBtn('categories', 'Catégories')}
          {linkBtn('nouveautes', 'Nouveautés')}
          {linkBtn('promotions', 'Promotions')}
        </div>

        <div className="space-y-2.5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#C9A24D] font-medium mb-3">
            Espace Client
          </p>
          {linkBtn('panier', 'Mon panier')}
          {linkBtn('commander', 'Validation de commande')}
          {linkBtn('mes-commandes', 'Mes commandes & Suivi')}
          {linkBtn('mes-favoris', 'Mes favoris')}
          {linkBtn(user ? 'mon-compte' : 'connexion', user ? 'Mon compte' : 'Connexion')}
          {!user && linkBtn('inscription', 'Inscription gratuite')}
        </div>

        <div className="space-y-2.5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#C9A24D] font-medium mb-3">
            Informations
          </p>
          {linkBtn('a-propos', 'À propos de Ino')}
          {linkBtn('contact', 'Contact & Service client')}
          {linkBtn('faq', 'Questions fréquentes (FAQ)')}
          {linkBtn('cgv', 'Conditions générales de vente')}
          {linkBtn('confidentialite', 'Politique de confidentialité')}
          {linkBtn('admin', isAdmin ? 'Tableau de bord Admin' : 'Accès Administrateur')}
        </div>
      </div>

      <div className="border-t border-white/10 py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
          <p>© {new Date().getFullYear()} Ino. Tous droits réservés.</p>
          <p>
            Paiement à la livraison · MTN Mobile Money · Airtel Money · Livraison suivie
          </p>
        </div>
      </div>
    </footer>
  );
};
