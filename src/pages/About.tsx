import { Building2, Users, Target, Award, TrendingUp, Heart, CheckCircle } from 'lucide-react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';
import { useSEO } from '../hooks/useSEO';

export default function About() {
  useSEO('/about');

  return (
    <div className="min-h-screen bg-white">
      <TrackingScripts />
      <Header />

      <main className="pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20 animate-fade-in">
            <h1 className="text-5xl md:text-6xl font-bold text-dark mb-6">
              À propos de <span className="text-primary">Lengo 360</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Nous transformons la gestion d'entreprise en Afrique de l'Ouest avec des solutions innovantes et accessibles.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-20 animate-slide-up">
            <div className="bg-orange-50 rounded-2xl p-10 border-2 border-orange-100">
              <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center mb-6 shadow-md">
                <Target className="text-white" size={32} />
              </div>
              <h2 className="text-3xl font-bold text-dark mb-4">Notre Mission</h2>
              <p className="text-gray-700 leading-relaxed text-lg">
                Rendre la gestion d'entreprise simple et accessible pour toutes les entreprises africaines,
                des PME aux grandes organisations. Nous croyons que chaque entreprise mérite des outils
                professionnels pour réussir et croître durablement.
              </p>
            </div>

            <div className="bg-orange-50 rounded-2xl p-10 border-2 border-orange-100">
              <div className="w-16 h-16 bg-secondary rounded-xl flex items-center justify-center mb-6 shadow-md">
                <Award className="text-white" size={32} />
              </div>
              <h2 className="text-3xl font-bold text-dark mb-4">Notre Vision</h2>
              <p className="text-gray-700 leading-relaxed text-lg">
                Devenir la plateforme de référence pour la gestion d'entreprise en Afrique, en offrant
                des solutions innovantes qui accompagnent la transformation digitale et la croissance
                économique du continent.
              </p>
            </div>
          </div>

          <div className="bg-gray-900 rounded-3xl p-12 mb-20 text-white animate-scale-in shadow-2xl">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-black mb-4">EASY LINK GUINEA</h2>
              <p className="text-xl text-gray-300">L'innovation au service de votre réussite</p>
            </div>
            <div className="grid md:grid-cols-3 gap-10">
              <div className="text-center">
                <div className="w-20 h-20 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <Building2 size={40} />
                </div>
                <h3 className="text-2xl font-bold mb-3">Entreprise locale</h3>
                <p className="text-gray-300 text-lg">Fondée en Guinée, au cœur de l'Afrique de l'Ouest</p>
              </div>
              <div className="text-center">
                <div className="w-20 h-20 bg-secondary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <Users size={40} />
                </div>
                <h3 className="text-2xl font-bold mb-3">Équipe passionnée</h3>
                <p className="text-gray-300 text-lg">Des experts dédiés à votre succès</p>
              </div>
              <div className="text-center">
                <div className="w-20 h-20 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <Heart size={40} />
                </div>
                <h3 className="text-2xl font-bold mb-3">Engagement local</h3>
                <p className="text-gray-300 text-lg">Soutenir la croissance des entreprises africaines</p>
              </div>
            </div>
          </div>

          <div className="mb-20 animate-fade-in">
            <h2 className="text-4xl font-bold text-dark text-center mb-12">Nos Valeurs</h2>
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  icon: TrendingUp,
                  title: 'Innovation',
                  color: 'primary',
                  description: 'Nous innovons constamment pour offrir les meilleures solutions technologiques adaptées au contexte africain.'
                },
                {
                  icon: Users,
                  title: 'Proximité',
                  color: 'secondary',
                  description: 'Nous sommes proches de nos clients et à l\'écoute de leurs besoins pour offrir un accompagnement personnalisé.'
                },
                {
                  icon: Award,
                  title: 'Excellence',
                  color: 'primary',
                  description: 'Nous visons l\'excellence dans tout ce que nous faisons, de la qualité du produit au service client.'
                }
              ].map((value, index) => (
                <div key={index} className="bg-white rounded-2xl p-8 border-2 border-gray-100 hover:border-primary hover:shadow-xl transition-all">
                  <div className={`w-16 h-16 ${value.color === 'primary' ? 'bg-primary' : 'bg-secondary'} rounded-xl flex items-center justify-center mb-6 shadow-md`}>
                    <value.icon className="text-white" size={32} />
                  </div>
                  <h3 className="text-2xl font-bold text-dark mb-4">{value.title}</h3>
                  <p className="text-gray-600 leading-relaxed text-lg">{value.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-orange-50 rounded-3xl p-12 text-center animate-scale-in border-2 border-orange-100">
            <h2 className="text-4xl font-bold text-dark mb-6">Pourquoi choisir Lengo 360 ?</h2>
            <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-10">
              {[
                'Solution 100% adaptée au marché africain',
                'Support client réactif en français',
                'Prix accessibles pour toutes les entreprises',
                'Mises à jour régulières et nouvelles fonctionnalités',
                'Sécurité des données garantie',
                'Formation et accompagnement inclus'
              ].map((point, index) => (
                <div key={index} className="flex items-center gap-3 text-left">
                  <CheckCircle className="text-primary flex-shrink-0" size={24} />
                  <span className="text-gray-700 text-lg font-medium">{point}</span>
                </div>
              ))}
            </div>
            <a
              href="/register"
              className="inline-block px-10 py-4 bg-secondary text-white font-bold text-lg rounded-xl hover:opacity-90 transition-all shadow-lg"
            >
              Commencer maintenant
            </a>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
