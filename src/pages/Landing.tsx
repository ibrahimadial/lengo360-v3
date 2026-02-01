import { useState, useEffect } from 'react';
import { Building2, Users, Target, TrendingUp, BarChart3, Calendar, FileText, DollarSign, Package, Shield, Zap, Globe } from 'lucide-react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import Pricing from '../components/landing/Pricing';
import TrackingScripts from '../components/analytics/TrackingScripts';
import { getAppUrl } from '../utils/navigation';
import { supabase } from '../lib/supabase';
import { useSEO } from '../hooks/useSEO';

export default function Landing() {
  const [defaultPlanId, setDefaultPlanId] = useState<string>('');
  const [trialDays, setTrialDays] = useState<number>(0);

  useSEO('/');

  useEffect(() => {
    loadDefaultPlan();
  }, []);

  const loadDefaultPlan = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('id, trial_days')
        .eq('is_active', true)
        .order('price_monthly', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setDefaultPlanId(data.id);
        setTrialDays(data.trial_days || 0);
      }
    } catch (error) {
    }
  };

  const getTrialUrl = () => {
    if (!defaultPlanId) return getAppUrl('/register');
    return getAppUrl(`/register?plan=${defaultPlanId}&trial=true`);
  };

  return (
    <div className="min-h-screen bg-white">
      <TrackingScripts />
      <Header />

      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 bg-primary/15">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center mb-12 sm:mb-16">
            <div className="animate-fade-in">
              <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-primary/10 rounded-full mb-4 sm:mb-6">
                <Zap className="text-primary" size={14} />
                <span className="text-xs sm:text-sm font-semibold text-primary">Solution complète de gestion d'entreprise</span>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-black text-dark mb-4 sm:mb-6 leading-tight">
                Bienvenue chez <span className="text-primary">Lengo 360</span>
              </h1>
              <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-gray-600 leading-relaxed mb-6 sm:mb-8">
                La plateforme tout-en-un qui révolutionne la gestion d'entreprise.
                Centralisez vos opérations, automatisez vos processus et développez votre activité.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <a
                  href={getTrialUrl()}
                  className="px-6 sm:px-8 py-3 sm:py-4 bg-primary text-white text-sm sm:text-base font-bold rounded-xl hover:shadow-xl transition-all text-center"
                >
                  {trialDays > 0 ? `Essayer gratuitement pendant ${trialDays} ${trialDays === 1 ? 'jour' : 'jours'}` : 'Commencer maintenant'}
                </a>
                <a
                  href="/contact"
                  className="px-6 sm:px-8 py-3 sm:py-4 bg-white border-2 border-gray-300 text-dark text-sm sm:text-base font-bold rounded-xl hover:border-primary hover:shadow-xl transition-all text-center"
                >
                  Demander une démo
                </a>
              </div>
            </div>

            <div className="animate-slide-up relative">
              <div className="relative overflow-hidden rounded-b-3xl">
                <img
                  src="/hero-business-woman.png"
                  alt="Professionnelle utilisant la plateforme Lengo 360"
                  className="w-full h-auto object-contain"
                />
                <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/15 to-transparent pointer-events-none rounded-b-3xl"></div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mb-16 sm:mb-20 animate-slide-up">
            <div className="bg-white rounded-xl sm:rounded-2xl p-6 sm:p-8 shadow-lg hover:shadow-2xl transition-all">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-primary rounded-xl flex items-center justify-center mb-4 sm:mb-6">
                <Zap className="text-white" size={24} />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-dark mb-2 sm:mb-3">Gagnez du temps</h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Automatisez vos processus répétitifs et concentrez-vous sur ce qui compte vraiment : développer votre activité et servir vos clients.
              </p>
            </div>

            <div className="bg-white rounded-xl sm:rounded-2xl p-6 sm:p-8 shadow-lg hover:shadow-2xl transition-all">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-primary rounded-xl flex items-center justify-center mb-4 sm:mb-6">
                <TrendingUp className="text-white" size={24} />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-dark mb-2 sm:mb-3">Boostez votre croissance</h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Prenez des décisions éclairées grâce à des tableaux de bord en temps réel et des analyses approfondies de vos performances.
              </p>
            </div>

            <div className="bg-white rounded-xl sm:rounded-2xl p-6 sm:p-8 shadow-lg hover:shadow-2xl transition-all">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-primary rounded-xl flex items-center justify-center mb-4 sm:mb-6">
                <Shield className="text-white" size={24} />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-dark mb-2 sm:mb-3">Sécurisez vos données</h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Vos informations sont protégées avec un chiffrement de niveau bancaire et des sauvegardes automatiques quotidiennes.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="fonctionnalités" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-black text-dark mb-6">
              8 Modules Puissants pour <span className="text-primary">Tout Gérer</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Une suite complète d'outils interconnectés pour piloter chaque aspect de votre entreprise
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: BarChart3,
                title: 'CRM & Ventes',
                description: 'Gérez vos clients, prospects et opportunités commerciales en un seul endroit'
              },
              {
                icon: DollarSign,
                title: 'Comptabilité',
                description: 'Suivez vos finances, factures, dépenses et générez des rapports en temps réel'
              },
              {
                icon: Package,
                title: 'Stock & Inventaire',
                description: 'Contrôlez vos stocks, mouvements de produits et approvisionnements'
              },
              {
                icon: Calendar,
                title: 'Gestion de Projet',
                description: 'Planifiez, suivez et livrez vos projets avec des outils de collaboration'
              },
              {
                icon: Users,
                title: 'Ressources Humaines',
                description: 'Gérez vos employés, congés, présences et paie efficacement'
              },
              {
                icon: FileText,
                title: 'Documents',
                description: 'Centralisez et organisez tous vos documents importants'
              },
              {
                icon: TrendingUp,
                title: 'Analytics',
                description: 'Prenez des décisions éclairées avec des tableaux de bord détaillés'
              },
              {
                icon: Shield,
                title: 'Sécurité',
                description: 'Vos données sont protégées avec un chiffrement de niveau bancaire'
              }
            ].map((module, index) => (
              <div key={index} className="bg-gray-50 rounded-2xl p-6 hover:shadow-xl transition-all">
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                  <module.icon className="text-white" size={24} />
                </div>
                <h3 className="text-xl font-bold text-dark mb-2">{module.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{module.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-primary">
        <div className="max-w-7xl mx-auto">
          <div className="text-center text-white">
            <h2 className="text-4xl md:text-5xl font-black mb-6">
              Pourquoi Choisir Lengo 360 ?
            </h2>
            <p className="text-xl mb-12 opacity-90 max-w-3xl mx-auto">
              Une solution pensée pour les besoins réels des entreprises africaines
            </p>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
                <div className="text-5xl font-black mb-4">100%</div>
                <div className="text-xl font-bold mb-2">Cloud</div>
                <p className="opacity-90">Accédez à vos données partout, tout le temps</p>
              </div>
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
                <div className="text-5xl font-black mb-4">24/7</div>
                <div className="text-xl font-bold mb-2">Support</div>
                <p className="opacity-90">Une équipe dédiée à votre réussite</p>
              </div>
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
                <div className="text-5xl font-black mb-4">98%</div>
                <div className="text-xl font-bold mb-2">Satisfaction</div>
                <p className="opacity-90">Nos clients nous font confiance</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Pricing />

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-black text-dark mb-6">
            Prêt à Transformer Votre Entreprise ?
          </h2>
          <p className="text-xl text-gray-600 mb-10">
            Rejoignez des centaines d'entreprises qui ont choisi Lengo 360 pour gérer leur croissance
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href={getTrialUrl()}
              className="px-8 py-4 bg-primary text-white font-bold rounded-xl hover:shadow-xl transition-all"
            >
              {trialDays > 0 ? `Essayer gratuitement pendant ${trialDays} ${trialDays === 1 ? 'jour' : 'jours'}` : 'Commencer maintenant'}
            </a>
            <a
              href="/contact"
              className="px-8 py-4 bg-white border-2 border-gray-300 text-dark font-bold rounded-xl hover:border-primary hover:shadow-xl transition-all"
            >
              Parler à un expert
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
