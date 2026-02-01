import { BarChart3, DollarSign, Package, Calendar, Users, FileText, TrendingUp, Shield, CheckCircle2, ArrowRight, Sparkles, X, Network } from 'lucide-react';
import { useState } from 'react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';
import { useSEO } from '../hooks/useSEO';

interface Module {
  icon: any;
  title: string;
  description: string;
  color: string;
  iconBg: string;
  iconColor: string;
  features: string[];
}

export default function Services() {
  useSEO('/services');

  const [selectedModule, setSelectedModule] = useState<Module | null>(null);

  const modules = [
    {
      icon: BarChart3,
      title: 'CRM & Gestion des Ventes',
      description: 'Optimisez votre cycle de vente de A à Z avec notre module CRM complet',
      color: 'bg-gradient-to-br from-blue-500 to-blue-700',
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      features: [
        'Gestion complète des clients et prospects',
        'Suivi du pipeline de ventes en temps réel',
        'Automatisation des relances commerciales',
        'Rapports de performance et prévisions'
      ]
    },
    {
      icon: DollarSign,
      title: 'Comptabilité & Finance',
      description: 'Gérez vos finances avec précision et conformité',
      color: 'bg-gradient-to-br from-emerald-500 to-emerald-700',
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-600',
      features: [
        'Facturation automatique et personnalisable',
        'Suivi des dépenses et recettes',
        'Gestion de la trésorerie',
        'Rapports financiers en temps réel'
      ]
    },
    {
      icon: Package,
      title: 'Gestion de Stock',
      description: 'Contrôlez votre inventaire avec une visibilité totale',
      color: 'bg-gradient-to-br from-orange-500 to-orange-700',
      iconBg: 'bg-orange-100',
      iconColor: 'text-orange-600',
      features: [
        'Suivi en temps réel des stocks',
        'Gestion des mouvements (entrées/sorties)',
        'Alertes de réapprovisionnement',
        'Code-barres et traçabilité'
      ]
    },
    {
      icon: Calendar,
      title: 'Gestion de Projets',
      description: 'Planifiez, exécutez et livrez vos projets avec succès',
      color: 'bg-gradient-to-br from-violet-500 to-violet-700',
      iconBg: 'bg-violet-100',
      iconColor: 'text-violet-600',
      features: [
        'Planning et diagramme de Gantt',
        'Gestion des tâches et sous-tâches',
        'Collaboration en équipe',
        'Suivi du temps et des coûts'
      ]
    },
    {
      icon: Users,
      title: 'Ressources Humaines',
      description: 'Gérez efficacement votre capital humain',
      color: 'bg-gradient-to-br from-rose-500 to-rose-700',
      iconBg: 'bg-rose-100',
      iconColor: 'text-rose-600',
      features: [
        'Dossiers employés complets',
        'Gestion des congés et absences',
        'Suivi des présences',
        'Calcul automatique de la paie'
      ]
    },
    {
      icon: FileText,
      title: 'Gestion Documentaire',
      description: 'Centralisez et organisez tous vos documents',
      color: 'bg-gradient-to-br from-cyan-500 to-cyan-700',
      iconBg: 'bg-cyan-100',
      iconColor: 'text-cyan-600',
      features: [
        'Stockage cloud sécurisé',
        'Organisation par catégories',
        'Recherche avancée',
        'Partage et collaboration'
      ]
    },
    {
      icon: TrendingUp,
      title: 'Analytics & Reporting',
      description: 'Prenez des décisions basées sur des données fiables',
      color: 'bg-gradient-to-br from-amber-500 to-amber-700',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      features: [
        'Tableaux de bord personnalisables',
        'KPIs en temps réel',
        'Rapports automatisés',
        'Analyse prédictive'
      ]
    },
    {
      icon: Shield,
      title: 'Sécurité & Conformité',
      description: 'Protégez vos données avec une sécurité de niveau entreprise',
      color: 'bg-gradient-to-br from-slate-600 to-slate-800',
      iconBg: 'bg-slate-100',
      iconColor: 'text-slate-600',
      features: [
        'Chiffrement de bout en bout',
        'Authentification multi-facteurs',
        'Gestion fine des permissions',
        'Audit trail complet'
      ]
    },
    {
      icon: Network,
      title: 'Réseau',
      description: 'Connectez et gérez votre réseau professionnel efficacement',
      color: 'bg-gradient-to-br from-indigo-500 to-indigo-700',
      iconBg: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
      features: [
        'Gestion des contacts professionnels',
        'Suivi des interactions clients',
        'Cartographie du réseau',
        'Opportunités de collaboration'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <TrackingScripts />
      <Header />

      <main className="pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-100 rounded-full text-primary font-semibold text-sm mb-6">
              <Sparkles size={16} />
              9 Modules Puissants
            </div>
            <h1 className="text-5xl md:text-6xl font-black mb-6">
              Découvrez Nos <span className="text-primary">Solutions</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Une plateforme complète et intégrée pour gérer tous les aspects de votre entreprise
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
            {modules.map((module, index) => (
              <div
                key={index}
                className="group bg-white rounded-2xl shadow-sm hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 hover:border-primary/20 hover:-translate-y-2 cursor-pointer"
                onClick={() => setSelectedModule(module)}
              >
                <div className={`${module.color} h-2`}></div>

                <div className="p-6">
                  <div className={`${module.iconBg} w-16 h-16 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <module.icon size={32} className={module.iconColor} />
                  </div>

                  <h3 className="text-lg font-bold text-primary mb-3">
                    {module.title}
                  </h3>

                  <p className="text-gray-600 text-sm mb-6 leading-relaxed">
                    {module.description}
                  </p>

                  <button
                    className="inline-flex items-center gap-2 text-primary font-semibold text-sm group-hover:gap-3 transition-all"
                  >
                    En savoir plus
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {selectedModule && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedModule(null)}>
              <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className={`${selectedModule.color} p-8 text-white relative`}>
                  <button
                    onClick={() => setSelectedModule(null)}
                    className="absolute top-6 right-6 w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors"
                  >
                    <X size={24} />
                  </button>

                  <div className={`${selectedModule.iconBg} w-20 h-20 rounded-2xl flex items-center justify-center mb-6`}>
                    <selectedModule.icon size={40} className={selectedModule.iconColor} />
                  </div>

                  <h2 className="text-3xl font-black mb-4">{selectedModule.title}</h2>
                  <p className="text-lg opacity-90">{selectedModule.description}</p>
                </div>

                <div className="p-8">
                  <h3 className="text-2xl font-bold text-dark mb-6">Fonctionnalités principales</h3>
                  <div className="grid md:grid-cols-2 gap-4 mb-8">
                    {selectedModule.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <CheckCircle2 className="text-primary flex-shrink-0 mt-1" size={20} />
                        <span className="text-gray-700">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4">
                    <a
                      href="/register"
                      className="px-6 py-3 bg-gradient-to-r from-primary to-orange-600 text-white font-bold rounded-xl hover:shadow-xl transition-all text-center"
                    >
                      Commencer avec ce module
                    </a>
                    <a
                      href="/contact"
                      className="px-6 py-3 bg-gray-100 text-dark font-bold rounded-xl hover:bg-gray-200 transition-all text-center"
                    >
                      Demander une démo
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-12 md:p-16 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl"></div>

            <div className="relative z-10">
              <div className="text-center mb-12">
                <h2 className="text-4xl md:text-5xl font-black mb-6">
                  Une Plateforme Tout-en-Un
                </h2>
                <p className="text-xl text-gray-300 max-w-3xl mx-auto">
                  Tous nos modules communiquent entre eux pour une expérience fluide et cohérente
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-8 mb-12">
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center border border-white/20">
                  <div className="text-5xl font-black bg-gradient-to-r from-primary to-orange-500 bg-clip-text text-transparent mb-3">0</div>
                  <div className="text-gray-300 font-medium">Saisie multiple des données</div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center border border-white/20">
                  <div className="text-5xl font-black bg-gradient-to-r from-primary to-orange-500 bg-clip-text text-transparent mb-3">100%</div>
                  <div className="text-gray-300 font-medium">Automatisation possible</div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center border border-white/20">
                  <div className="text-5xl font-black bg-gradient-to-r from-primary to-orange-500 bg-clip-text text-transparent mb-3">24/7</div>
                  <div className="text-gray-300 font-medium">Accès à vos données</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="/register"
                  className="relative px-8 py-4 bg-primary text-white font-bold rounded-xl hover:shadow-2xl hover:scale-105 transition-all text-center overflow-hidden group"
                >
                  <span className="relative z-10">Essayer gratuitement</span>
                  <span className="absolute inset-0 rounded-xl opacity-75 blur-lg bg-white/30 animate-[spin_3s_linear_infinite]" style={{
                    background: 'conic-gradient(from 0deg, transparent 0%, white 25%, transparent 50%, white 75%, transparent 100%)',
                  }}></span>
                </a>
                <a
                  href="/contact"
                  className="px-8 py-4 bg-white/10 backdrop-blur-sm border-2 border-white/30 text-white font-bold rounded-xl hover:bg-white/20 transition-all text-center"
                >
                  Demander une démo
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
