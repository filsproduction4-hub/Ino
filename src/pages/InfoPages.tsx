import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ChevronDown, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FAQ_ITEMS, HERO_BANNER_IMAGE } from '../data/seedCatalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { generateSafeId } from '../utils/format';

export const InfoPages: React.FC = () => {
  const { route, navigate, showToast } = useStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Contact form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const id = generateSafeId('msg');
    try {
      await setDoc(doc(db, 'contactMessages', id), {
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 180),
        phone: phone.trim() ? phone.trim().slice(0, 32) : null,
        subject: subject.trim().slice(0, 160),
        message: message.trim().slice(0, 2000),
        read: false,
        createdAt: serverTimestamp(),
      });
      setSentSuccess(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Votre message a bien été transmis à la boutique Ino.');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
    } finally {
      setSending(false);
    }
  };

  if (route === 'a-propos') {
    return (
      <div className="max-w-5xl mx-auto px-6 py-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
              Maison Ino
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#141417] leading-tight">
              Sublimer chaque femme avec authenticité et raffinement.
            </h1>
            <p className="text-sm text-[#141417]/75 leading-relaxed">
              Fondée pour offrir une expérience d’achat moderne, fiable et transparente, la boutique Ino sélectionne rigoureusement des perruques naturelles, lace frontales HD, lace closures et coupes prêtes à porter.
            </p>
            <p className="text-sm text-[#141417]/75 leading-relaxed">
              Notre ambition : permettre à chaque cliente de découvrir, comparer et commander sa perruque depuis son téléphone Android, iPhone ou ordinateur, avec une livraison suivie jusqu’à domicile ou retrait en boutique.
            </p>
            <button
              type="button"
              onClick={() => navigate('boutique')}
              className="px-6 py-3 bg-[#141417] text-white text-xs font-medium"
            >
              Découvrir nos collections
            </button>
          </div>

          <div className="lg:col-span-6 aspect-[4/3] bg-[#FAF0F2] border border-black/10 overflow-hidden">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Maison Ino"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    );
  }

  if (route === 'contact') {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="pb-6 border-b border-black/[0.08] mb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            Service Client
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
            Contactez la boutique Ino
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <p className="text-sm text-[#141417]/75 leading-relaxed">
              Une question sur la densité, la taille du bonnet, un coloris ou le suivi d’une livraison ? Notre équipe vous répond rapidement.
            </p>

            <div className="space-y-4 bg-white border border-black/[0.08] p-6">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#A6802E] mt-1" />
                <div>
                  <p className="text-xs text-[#141417]/55">Téléphone</p>
                  <p className="text-sm font-semibold">+237 6 99 00 11 22</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#A6802E] mt-1" />
                <div>
                  <p className="text-xs text-[#141417]/55">E-mail</p>
                  <p className="text-sm font-semibold">contact@ino-perruques.com</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#A6802E] mt-1" />
                <div>
                  <p className="text-xs text-[#141417]/55">Showroom & Retrait</p>
                  <p className="text-sm font-semibold">Boulevard de la Liberté, Akwa — Douala</p>
                </div>
              </div>
            </div>

            <a
              href="https://wa.me/237699001122?text=Bonjour%20Ino%2C%20j%27ai%20une%20question."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-5 bg-[#141417] text-white text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2A2A32]"
            >
              <MessageCircle className="w-4 h-4 text-[#C9A24D]" />
              <span>Discuter directement sur WhatsApp</span>
            </a>
          </div>

          <div className="lg:col-span-7 bg-white border border-black/[0.08] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-[#141417] mb-5">
              Envoyer un message
            </h2>
            {sentSuccess ? (
              <div className="bg-[#FAF0F2] p-6 space-y-3">
                <p className="font-semibold text-[#141417]">Message envoyé avec succès !</p>
                <p className="text-sm text-[#141417]/75">
                  Notre équipe vous répondra dans les plus brefs délais.
                </p>
                <button
                  type="button"
                  onClick={() => setSentSuccess(false)}
                  className="text-xs font-semibold underline"
                >
                  Envoyer un autre message
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                      Nom complet *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                      E-mail *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                      Téléphone (optionnel)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                      Objet *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#141417]/75 mb-1.5">
                    Message *
                  </label>
                  <textarea
                    required
                    minLength={5}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF8F8] border border-black/15 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={sending}
                  className="px-6 py-3 bg-[#141417] text-white text-xs font-medium hover:bg-[#2A2A32]"
                >
                  {sending ? 'Envoi...' : 'Envoyer le message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (route === 'faq') {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="pb-6 border-b border-black/[0.08] mb-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[#A6802E] font-medium">
            Aide & Conseils
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#141417] mt-1">
            Questions Fréquentes (FAQ)
          </h1>
        </div>

        <div className="divide-y divide-black/[0.08] bg-white border border-black/[0.08]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-[#FAF8F8]"
                >
                  <span className="text-sm sm:text-base font-semibold text-[#141417]">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#141417]/75 leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (route === 'cgv') {
    return (
      <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
        <h1 className="font-display text-4xl font-semibold text-[#141417] pb-4 border-b border-black/[0.08]">
          Conditions Générales de Vente (CGV)
        </h1>
        <div className="bg-white border border-black/[0.08] p-8 space-y-5 text-sm text-[#141417]/80 leading-relaxed">
          <section>
            <h2 className="font-semibold text-[#141417] mb-1">1. Objet et Gratuité d’accès</h2>
            <p>
              La boutique en ligne Ino propose des perruques naturelles, synthétiques et accessoires capillaires. La consultation du catalogue, la création d’un compte client et la passation de commande sont entièrement gratuites, hors prix des articles et frais de livraison applicables.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-[#141417] mb-1">2. Prix et Paiement</h2>
            <p>
              Tous les prix sont affichés en Francs CFA (FCFA). Les modes de paiement acceptés incluent le paiement à la livraison, MTN Mobile Money, Airtel Money et carte bancaire selon disponibilité. Les paiements électroniques sont confirmés par notre équipe avant l’expédition définitive.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-[#141417] mb-1">3. Livraison & Retrait</h2>
            <p>
              Les frais de livraison varient selon la ville choisie et sont offerts dès 100 000 FCFA d’achat ou en cas de retrait auprès de la boutique. Chaque commande reçoit un numéro unique INO permettant le suivi en ligne.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-[#141417] mb-1">4. Échanges & Hygiène</h2>
            <p>
              Pour des raisons d’hygiène, les perruques dont la dentelle a été découpée, collée ou portée ne peuvent être reprises. Un échange est possible sous 48h dans l’emballage d’origine intact.
            </p>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
      <h1 className="font-display text-4xl font-semibold text-[#141417] pb-4 border-b border-black/[0.08]">
        Politique de Confidentialité
      </h1>
      <div className="bg-white border border-black/[0.08] p-8 space-y-5 text-sm text-[#141417]/80 leading-relaxed">
        <section>
          <h2 className="font-semibold text-[#141417] mb-1">1. Collecte des données</h2>
          <p>
            Ino collecte uniquement les informations nécessaires au traitement et à la livraison de vos commandes (nom, numéro de téléphone, ville, adresse de livraison et adresse e-mail le cas échéant).
          </p>
        </section>
        <section>
          <h2 className="font-semibold text-[#141417] mb-1">2. Protection & Sécurité</h2>
          <p>
            Toutes les communications sont chiffrées via HTTPS. Vos données personnelles sont isolées et accessibles uniquement par vous-même (via votre compte authentifié) et par l’équipe habilitée de la boutique Ino pour la gestion de votre livraison.
          </p>
        </section>
        <section>
          <h2 className="font-semibold text-[#141417] mb-1">3. Vos droits</h2>
          <p>
            Vous pouvez modifier vos informations personnelles et adresses depuis la page « Mon compte » ou demander la suppression de vos données à contact@ino-perruques.com.
          </p>
        </section>
      </div>
    </div>
  );
};
