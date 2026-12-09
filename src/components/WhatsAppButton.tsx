import React from 'react';
import { MessageCircle } from 'lucide-react';

export const WhatsAppButton: React.FC = () => {
  const message = encodeURIComponent(
    'Bonjour Ino, je souhaite obtenir des renseignements sur vos perruques.'
  );
  const href = `https://wa.me/237699001122?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter la boutique Ino sur WhatsApp"
      className="fixed bottom-5 right-5 z-30 h-12 px-4 bg-[#141417] text-white border border-[#C9A24D]/60 shadow-lg inline-flex items-center gap-2 hover:bg-[#25D366] hover:border-[#25D366] hover:text-white transition-colors"
    >
      <MessageCircle className="w-5 h-5 text-[#C9A24D]" />
      <span className="text-xs font-medium hidden sm:inline">WhatsApp Ino</span>
    </a>
  );
};
