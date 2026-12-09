/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { WhatsAppButton } from './components/WhatsAppButton';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPages } from './pages/AccountPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartAndCheckoutPage } from './pages/CartAndCheckoutPage';
import { HomePage } from './pages/HomePage';
import { InfoPages } from './pages/InfoPages';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';

function StorefrontRouter() {
  const { route, toastMessage } = useStore();

  const renderPage = () => {
    switch (route) {
      case 'accueil':
        return <HomePage />;
      case 'boutique':
      case 'categories':
      case 'nouveautes':
      case 'promotions':
        return <ShopPage />;
      case 'produit':
        return <ProductDetailPage />;
      case 'panier':
      case 'commander':
        return <CartAndCheckoutPage />;
      case 'connexion':
      case 'inscription':
      case 'mon-compte':
      case 'mes-commandes':
      case 'mes-favoris':
        return <AccountPages />;
      case 'a-propos':
      case 'contact':
      case 'faq':
      case 'cgv':
      case 'confidentialite':
        return <InfoPages />;
      case 'admin':
        return <AdminDashboardPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F8] text-[#141417]">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <CartDrawer />
      <WhatsAppButton />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#141417] text-white border border-[#C9A24D]/50 px-5 py-3 text-xs font-medium shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StorefrontRouter />
      </StoreProvider>
    </ErrorBoundary>
  );
}
