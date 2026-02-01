import { Mail, Phone, MapPin, Send, MessageSquare, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';
import { supabase } from '../lib/supabase';
import { useSEO } from '../hooks/useSEO';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: {
        sitekey: string;
        callback?: (token: string) => void;
        theme?: string;
      }) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export default function Contact() {
  useSEO('/contact');

  const [selectedCountry, setSelectedCountry] = useState<'guinea' | 'morocco'>('guinea');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [turnstileEnabled, setTurnstileEnabled] = useState(false);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string>('');
  const [turnstileLoaded, setTurnstileLoaded] = useState(false);
  const [turnstileError, setTurnstileError] = useState(false);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string>('');

  const [contactData, setContactData] = useState({
    contactEmail: 'contact@lengo360.com',
    guineaEmail: 'contact@lengo360.com',
    moroccoEmail: 'contact.ma@lengo360.com',
    guineaPhone: '+224 620 00 00 00',
    moroccoPhone: '+212 5XX XX XX XX',
    guineaAddress: 'Conakry, Guinée',
    moroccoAddress: 'Casablanca, Maroc',
    guineaRegion: "Afrique de l'Ouest",
    moroccoRegion: 'Afrique du Nord'
  });

  const countryData = {
    guinea: {
      flag: '🇬🇳',
      name: 'Guinée',
      email: contactData.guineaEmail,
      phone: contactData.guineaPhone,
      phoneLink: contactData.guineaPhone.replace(/\s/g, ''),
      address: contactData.guineaAddress,
      region: contactData.guineaRegion
    },
    morocco: {
      flag: '🇲🇦',
      name: 'Maroc',
      email: contactData.moroccoEmail,
      phone: contactData.moroccoPhone,
      phoneLink: contactData.moroccoPhone.replace(/\s/g, ''),
      address: contactData.moroccoAddress,
      region: contactData.moroccoRegion
    }
  };

  useEffect(() => {
    loadContactSettings();
  }, []);

  const loadContactSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('contact_email, guinea_email, morocco_email, guinea_phone, morocco_phone, guinea_address, morocco_address, guinea_region, morocco_region, turnstile_enabled, turnstile_site_key')
        .maybeSingle();

      if (error) {
        return;
      }

      if (data) {
        setContactData({
          contactEmail: data.contact_email || 'contact@lengo360.com',
          guineaEmail: data.guinea_email || 'contact@lengo360.com',
          moroccoEmail: data.morocco_email || 'contact.ma@lengo360.com',
          guineaPhone: data.guinea_phone || '+224 620 00 00 00',
          moroccoPhone: data.morocco_phone || '+212 5XX XX XX XX',
          guineaAddress: data.guinea_address || 'Conakry, Guinée',
          moroccoAddress: data.morocco_address || 'Casablanca, Maroc',
          guineaRegion: data.guinea_region || "Afrique de l'Ouest",
          moroccoRegion: data.morocco_region || 'Afrique du Nord'
        });

        if (data.turnstile_enabled && data.turnstile_site_key) {
          setTurnstileEnabled(true);
          setTurnstileSiteKey(data.turnstile_site_key);
        }
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (turnstileEnabled && turnstileSiteKey && !document.querySelector('script[src*="turnstile"]')) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        setTurnstileLoaded(true);
      };
      script.onerror = () => {
        setTurnstileError(true);
        setTurnstileLoaded(true);
      };
      document.head.appendChild(script);

      setTimeout(() => {
        if (!window.turnstile) {
          setTurnstileError(true);
          setTurnstileLoaded(true);
        }
      }, 10000);
    } else if (!turnstileEnabled) {
      setTurnstileLoaded(true);
    } else if (document.querySelector('script[src*="turnstile"]')) {
      setTurnstileLoaded(true);
    }
  }, [turnstileEnabled, turnstileSiteKey]);

  useEffect(() => {
    if (turnstileEnabled && turnstileSiteKey && turnstileLoaded && turnstileRef.current && window.turnstile && !widgetIdRef.current && !turnstileError) {
      try {
        widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
          sitekey: turnstileSiteKey,
          callback: (token: string) => {
            setTurnstileToken(token);
          },
          theme: 'light'
        });
      } catch (error) {
        setTurnstileError(true);
      }
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (e) {
        }
        widgetIdRef.current = '';
      }
    };
  }, [turnstileEnabled, turnstileSiteKey, turnstileLoaded]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (turnstileEnabled && !turnstileToken && !turnstileError) {
      setError('Veuillez compléter la vérification anti-robot');
      return;
    }

    setSending(true);
    setError('');
    setSuccess(false);

    try {
      const subjectMap = {
        demo: 'Demande de démo',
        support: 'Support technique',
        sales: 'Informations commerciales',
        partnership: 'Partenariat',
        other: 'Autre'
      };

      const selectedSubject = subjectMap[formData.subject as keyof typeof subjectMap] || formData.subject;
      const country = selectedCountry === 'guinea' ? 'Guinée 🇬🇳' : 'Maroc 🇲🇦';

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: 'Arial', sans-serif;
              line-height: 1.6;
              color: #333;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
              background-color: #f9f9f9;
            }
            .header {
              background: linear-gradient(135deg, #FF6B35 0%, #F7931E 100%);
              color: white;
              padding: 30px;
              text-align: center;
              border-radius: 10px 10px 0 0;
            }
            .content {
              background: white;
              padding: 30px;
              border-radius: 0 0 10px 10px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .info-row {
              margin: 15px 0;
              padding: 10px;
              background: #f5f5f5;
              border-left: 4px solid #FF6B35;
            }
            .label {
              font-weight: bold;
              color: #FF6B35;
              margin-bottom: 5px;
            }
            .message-box {
              background: #f9f9f9;
              padding: 20px;
              border-radius: 8px;
              margin-top: 20px;
              border: 1px solid #e0e0e0;
            }
            .footer {
              text-align: center;
              margin-top: 20px;
              padding: 20px;
              color: #666;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0;">📧 Nouveau message de contact</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Lengo360 - Plateforme de gestion</p>
            </div>
            <div class="content">
              <p style="font-size: 16px; margin-bottom: 20px;">Vous avez reçu un nouveau message depuis le formulaire de contact de Lengo360.</p>

              <div class="info-row">
                <div class="label">👤 Nom complet</div>
                <div>${formData.name}</div>
              </div>

              <div class="info-row">
                <div class="label">📧 Email</div>
                <div><a href="mailto:${formData.email}" style="color: #FF6B35;">${formData.email}</a></div>
              </div>

              ${formData.phone ? `
              <div class="info-row">
                <div class="label">📱 Téléphone</div>
                <div><a href="tel:${formData.phone}" style="color: #FF6B35;">${formData.phone}</a></div>
              </div>
              ` : ''}

              <div class="info-row">
                <div class="label">🌍 Pays sélectionné</div>
                <div>${country}</div>
              </div>

              <div class="info-row">
                <div class="label">📋 Sujet</div>
                <div>${selectedSubject}</div>
              </div>

              <div class="message-box">
                <div class="label" style="margin-bottom: 10px;">💬 Message</div>
                <div style="white-space: pre-wrap;">${formData.message}</div>
              </div>

              <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #f0f0f0;">
                <p style="margin: 0; color: #666; font-size: 14px;">
                  📅 Date d'envoi : ${new Date().toLocaleString('fr-FR', {
                    dateStyle: 'full',
                    timeStyle: 'short'
                  })}
                </p>
              </div>
            </div>
            <div class="footer">
              <p>Ce message a été envoyé depuis le formulaire de contact de <strong>Lengo360</strong></p>
              <p>© ${new Date().getFullYear()} Lengo360. Tous droits réservés.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const destinationEmail = countryData[selectedCountry].email;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-contact-form`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            to: destinationEmail,
            subject: `[Contact] ${selectedSubject} - ${formData.name}`,
            html: htmlContent,
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            country: selectedCountry,
            messageText: formData.message,
            turnstileToken: turnstileEnabled ? turnstileToken : undefined
          })
        }
      );

      const data = await response.json();


      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de l\'envoi');
      }

      setSuccess(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: ''
      });
      setTurnstileToken('');
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
      }

      setTimeout(() => {
        setSuccess(false);
      }, 5000);

    } catch (err: any) {
      const errorMessage = err.message || 'Une erreur est survenue lors de l\'envoi du message';
      setError(errorMessage);
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
      }
    } finally {
      setSending(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-white">
      <TrackingScripts />
      <Header />

      <main className="pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 animate-fade-in">
            <h1 className="text-5xl md:text-6xl font-bold text-dark mb-6">
              Contactez-<span className="text-primary">nous</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
              Notre équipe est à votre écoute pour répondre à toutes vos questions
            </p>

            <div className="flex items-center justify-center gap-3 mt-8">
              <span className="text-sm font-semibold text-gray-600">Sélectionnez votre pays :</span>
              <div className="inline-flex bg-gray-100 rounded-xl p-1 shadow-sm">
                <button
                  onClick={() => setSelectedCountry('guinea')}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-semibold transition-all ${
                    selectedCountry === 'guinea'
                      ? 'bg-white text-primary shadow-md'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <span className="text-xl">{countryData.guinea.flag}</span>
                  <span>Guinée</span>
                </button>
                <button
                  onClick={() => setSelectedCountry('morocco')}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-semibold transition-all ${
                    selectedCountry === 'morocco'
                      ? 'bg-white text-primary shadow-md'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <span className="text-xl">{countryData.morocco.flag}</span>
                  <span>Maroc</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8 mb-16 animate-slide-up">
            <div className="bg-white rounded-2xl p-8 border-2 border-gray-100 hover:border-primary hover:shadow-xl transition-all">
              <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center mb-6 shadow-md">
                <Mail className="text-white" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-dark mb-3">Email</h3>
              <p className="text-gray-600 mb-4">Écrivez-nous à tout moment</p>
              <a href={`mailto:${countryData[selectedCountry].email}`} className="text-primary font-semibold hover:underline">
                {countryData[selectedCountry].email}
              </a>
            </div>

            <div className="bg-white rounded-2xl p-8 border-2 border-gray-100 hover:border-primary hover:shadow-xl transition-all">
              <div className="w-16 h-16 bg-secondary rounded-xl flex items-center justify-center mb-6 shadow-md">
                <Phone className="text-white" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-dark mb-3">Téléphone</h3>
              <p className="text-gray-600 mb-4">Appelez-nous directement</p>
              <a href={countryData[selectedCountry].phoneLink} className="text-primary font-semibold hover:underline">
                {countryData[selectedCountry].phone}
              </a>
            </div>

            <div className="bg-white rounded-2xl p-8 border-2 border-gray-100 hover:border-primary hover:shadow-xl transition-all">
              <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center mb-6 shadow-md">
                <MapPin className="text-white" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-dark mb-3">Bureau</h3>
              <p className="text-gray-600 mb-4">Venez nous rendre visite</p>
              <p className="text-primary font-semibold">
                {countryData[selectedCountry].address}<br />
                {countryData[selectedCountry].region}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-12 animate-scale-in">
            <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border-2 border-gray-100">
              <div className="flex items-center gap-3 mb-8">
                <MessageSquare className="text-primary" size={32} />
                <h2 className="text-3xl font-bold text-dark">Envoyez-nous un message</h2>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {success && (
                  <div className="bg-green-50 border-2 border-green-500 rounded-xl p-4 flex items-start gap-3">
                    <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={24} />
                    <div>
                      <h4 className="font-bold text-green-900 mb-1">Message envoyé avec succès !</h4>
                      <p className="text-green-700 text-sm">Nous vous répondrons dans les plus brefs délais.</p>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="bg-red-50 border-2 border-red-500 rounded-xl p-4 flex items-start gap-3">
                    <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={24} />
                    <div>
                      <h4 className="font-bold text-red-900 mb-1">Erreur d'envoi</h4>
                      <p className="text-red-700 text-sm">{error}</p>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="name" className="block text-sm font-semibold text-dark mb-2">
                    Nom complet
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    disabled={sending}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-primary focus:outline-none transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                    placeholder="Votre nom"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-dark mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      disabled={sending}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-primary focus:outline-none transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                      placeholder="votre@email.com"
                    />
                  </div>

                  <div>
                    <label htmlFor="phone" className="block text-sm font-semibold text-dark mb-2">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      disabled={sending}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-primary focus:outline-none transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                      placeholder={countryData[selectedCountry].phone}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="subject" className="block text-sm font-semibold text-dark mb-2">
                    Sujet
                  </label>
                  <select
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                    disabled={sending}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-primary focus:outline-none transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                  >
                    <option value="">Sélectionnez un sujet</option>
                    <option value="demo">Demande de démo</option>
                    <option value="support">Support technique</option>
                    <option value="sales">Informations commerciales</option>
                    <option value="partnership">Partenariat</option>
                    <option value="other">Autre</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-semibold text-dark mb-2">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    disabled={sending}
                    rows={6}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-primary focus:outline-none transition-colors resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                    placeholder="Décrivez votre demande..."
                  />
                </div>

                {turnstileEnabled && !turnstileError && (
                  <div ref={turnstileRef} className="flex justify-center"></div>
                )}

                {turnstileError && (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-amber-800 text-sm">
                    La vérification anti-robot n'a pas pu se charger. Vous pouvez continuer sans vérification.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sending || success || (turnstileEnabled && !turnstileToken && !turnstileError)}
                  className={`
                    relative w-full px-8 py-4 font-bold rounded-xl transition-all duration-300 shadow-lg
                    flex items-center justify-center gap-2 overflow-hidden group
                    ${sending
                      ? 'bg-gray-400 cursor-wait scale-95'
                      : success
                        ? 'bg-green-500 cursor-default scale-100'
                        : 'bg-secondary hover:bg-opacity-90 hover:shadow-xl hover:scale-105 active:scale-95 cursor-pointer'
                    }
                    disabled:cursor-not-allowed text-white
                  `}
                >
                  <span className={`absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity duration-300 ${sending || success ? 'hidden' : ''}`}></span>

                  {sending ? (
                    <>
                      <div className="relative flex items-center gap-3">
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                        <span className="animate-pulse">Envoi en cours</span>
                        <div className="flex gap-1">
                          <span className="animate-bounce" style={{ animationDelay: '0ms' }}>.</span>
                          <span className="animate-bounce" style={{ animationDelay: '150ms' }}>.</span>
                          <span className="animate-bounce" style={{ animationDelay: '300ms' }}>.</span>
                        </div>
                      </div>
                    </>
                  ) : success ? (
                    <>
                      <CheckCircle size={20} className="animate-bounce" />
                      <span>Message envoyé !</span>
                    </>
                  ) : (
                    <>
                      <Send size={20} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 duration-300" />
                      <span>Envoyer le message</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="space-y-8">
              <div className="bg-gray-900 rounded-3xl p-8 md:p-12 text-white shadow-xl">
                <h2 className="text-3xl font-bold mb-6">Horaires d'ouverture</h2>
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center flex-shrink-0">
                      <Clock size={24} />
                    </div>
                    <div>
                      <p className="font-semibold text-lg">Lundi - Vendredi</p>
                      <p className="text-gray-300">8h00 - 18h00</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center flex-shrink-0">
                      <Clock size={24} />
                    </div>
                    <div>
                      <p className="font-semibold text-lg">Samedi</p>
                      <p className="text-gray-300">9h00 - 14h00</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center flex-shrink-0">
                      <Clock size={24} />
                    </div>
                    <div>
                      <p className="font-semibold text-lg">Dimanche</p>
                      <p className="text-gray-300">Fermé</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border-2 border-gray-100">
                <h2 className="text-3xl font-bold text-dark mb-6">Questions fréquentes</h2>
                <div className="space-y-6">
                  <div>
                    <h3 className="font-bold text-dark mb-2 text-lg">Proposez-vous une démo gratuite ?</h3>
                    <p className="text-gray-600">Oui, nous offrons une démo personnalisée de 30 minutes pour vous présenter toutes les fonctionnalités.</p>
                  </div>
                  <div>
                    <h3 className="font-bold text-dark mb-2 text-lg">Quel est le délai de réponse ?</h3>
                    <p className="text-gray-600">Nous répondons généralement sous 24h ouvrées à toutes les demandes.</p>
                  </div>
                  <div>
                    <h3 className="font-bold text-dark mb-2 text-lg">Support en français ?</h3>
                    <p className="text-gray-600">Absolument ! Notre équipe parle français et assure un support dans votre langue.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
