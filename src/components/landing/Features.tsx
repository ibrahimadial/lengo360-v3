import { ShoppingCart, DollarSign, Scale, FolderKanban, Users, Megaphone, Network, Settings, ArrowUpRight, CheckCircle } from 'lucide-react';

const features = [
  {
    icon: ShoppingCart,
    title: 'Vente & CRM',
    description: 'Gérez vos clients, prospects, devis, factures et suivez vos performances commerciales.',
    color: 'from-blue-500 to-cyan-500',
    benefits: ['Pipeline visuel', 'Automatisation', 'Analytics']
  },
  {
    icon: DollarSign,
    title: 'Finance',
    description: 'Comptabilité complète, suivi de trésorerie, dépenses, TVA et reporting financier.',
    color: 'from-green-500 to-emerald-500',
    benefits: ['Rapports en temps réel', 'Multi-devises', 'Conformité']
  },
  {
    icon: Scale,
    title: 'Juridique',
    description: 'Gestion des contrats, litiges, cabinets partenaires et frais juridiques.',
    color: 'from-purple-500 to-pink-500',
    benefits: ['Contrats digitaux', 'Alertes', 'Archives']
  },
  {
    icon: FolderKanban,
    title: 'Projets',
    description: 'Planification, suivi des tâches, collaboration et rapports de progression.',
    color: 'from-orange-500 to-red-500',
    benefits: ['Kanban & Gantt', 'Équipes', 'Deadlines']
  },
  {
    icon: Users,
    title: 'Ressources Humaines',
    description: 'Gestion des employés, congés, paie, recrutement et notes de frais.',
    color: 'from-indigo-500 to-blue-500',
    benefits: ['Paie automatisée', 'Congés', 'Recrutement']
  },
  {
    icon: Megaphone,
    title: 'Marketing',
    description: 'Campagnes Email & SMS, gestion des contenus et ressources marketing.',
    color: 'from-pink-500 to-rose-500',
    benefits: ['Campagnes', 'Segmentation', 'ROI tracking']
  },
  {
    icon: Network,
    title: 'Network',
    description: 'Réseau d\'entreprises, messagerie et opportunités d\'affaires.',
    color: 'from-teal-500 to-green-500',
    benefits: ['Réseau B2B', 'Messagerie', 'Opportunités']
  },
  {
    icon: Settings,
    title: 'Paramètres',
    description: 'Configuration complète, intégrations et gestion des notifications.',
    color: 'from-gray-500 to-slate-500',
    benefits: ['API ouverte', 'Intégrations', 'Personnalisation']
  },
];

export default function Features() {
  return (
    <section id="features" className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full mb-6">
            <CheckCircle className="text-primary" size={16} />
            <span className="text-sm font-semibold text-primary">8 Modules Complets</span>
          </div>
          <h2 className="text-4xl md:text-6xl font-black text-dark mb-6">
            Tout ce dont vous avez besoin,<br />
            <span className="bg-gradient-to-r from-primary to-orange-600 bg-clip-text text-transparent">en un seul endroit</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto font-medium">
            Une suite complète d'outils professionnels pour digitaliser et optimiser chaque aspect de votre entreprise
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group relative bg-white rounded-2xl p-6 border-2 border-gray-200 hover:border-primary/30 transition-all duration-500 cursor-pointer shadow-[0_10px_30px_-8px_rgba(0,0,0,0.2)] hover:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.25)] hover:-translate-y-1"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-5 rounded-2xl transition-opacity duration-500"
                   style={{ backgroundImage: `linear-gradient(to bottom right, var(--tw-gradient-stops))` }}></div>

              <div className="relative z-10">
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 shadow-lg`}>
                  <feature.icon className="text-white" size={28} />
                </div>

                <h3 className="text-xl font-bold text-dark mb-3 group-hover:text-primary transition-colors">
                  {feature.title}
                </h3>

                <p className="text-gray-600 mb-6 leading-relaxed">
                  {feature.description}
                </p>

                <div className="space-y-2 mb-6">
                  {feature.benefits.map((benefit, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm text-gray-500">
                      <CheckCircle size={14} className="text-primary" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>

                <button className="text-primary font-bold flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 group-hover:gap-3">
                  Découvrir
                  <ArrowUpRight size={18} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              </div>

              <div className={`absolute -inset-px bg-gradient-to-br ${feature.color} rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10 blur-sm`}></div>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <a href="/register" className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary to-orange-600 text-white font-bold rounded-xl shadow-xl hover:shadow-2xl hover:shadow-primary/50 transition-all">
            Découvrir tous les modules
            <ArrowUpRight size={20} />
          </a>
        </div>
      </div>
    </section>
  );
}
