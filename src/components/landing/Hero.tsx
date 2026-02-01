import { ArrowRight, Sparkles, Zap, Shield, TrendingUp, Rocket, Star } from 'lucide-react';

export default function Hero() {
  return (
    <section className="relative pt-32 pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-white to-gray-50"></div>

      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl" style={{ animationDelay: '2s' }}></div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-start mb-20">
          <div className="text-center lg:text-left animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full mb-8">
              <Sparkles className="text-primary" size={16} />
              <span className="text-sm font-semibold text-primary">Plateforme #1 en Afrique de l'Ouest</span>
            </div>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-dark mb-6 leading-tight">
              Simplifiez la gestion de <span className="bg-gradient-to-r from-primary via-orange-500 to-orange-600 bg-clip-text text-transparent">votre entreprise</span> avec Lengo 360
            </h1>

            <p className="text-xl md:text-2xl text-gray-600 mb-10 font-medium">
              Une plateforme complète et intuitive pour piloter vos ventes, finances, projets et RH en toute simplicité.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 lg:justify-start justify-center">
              <a
                href="/tarifs"
                className="group relative px-8 py-4 bg-gradient-to-r from-primary to-orange-600 text-white rounded-xl text-lg font-bold shadow-2xl hover:shadow-primary/50 transition-all duration-300 flex items-center justify-center gap-2 overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Essayer gratuitement
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-orange-600 to-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </a>
              <a
                href="#contact"
                className="px-8 py-4 bg-white border-2 border-gray-300 text-dark rounded-xl text-lg font-bold hover:border-primary hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Zap size={20} className="text-primary" />
                Demander une démo
              </a>
            </div>
          </div>

          <div className="relative animate-scale-in lg:mt-0 mt-8">
            <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 to-orange-600/20 rounded-3xl blur-2xl"></div>
            <div className="relative bg-white rounded-2xl shadow-2xl overflow-hidden">
              <img
                src="/hero-business-woman.png"
                alt="Professionnelle utilisant la plateforme Lengo 360"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>

        <div className="mt-24 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-12">
          {[
            { value: '500+', label: 'Entreprises', icon: Rocket },
            { value: '8', label: 'Modules', icon: Zap },
            { value: '5', label: 'Pays', icon: TrendingUp },
            { value: '98%', label: 'Satisfaction', icon: Star },
          ].map((stat, index) => (
            <div key={index} className="text-center group">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 to-orange-500/10 mb-4 group-hover:scale-110 transition-transform">
                <stat.icon className="text-primary" size={28} />
              </div>
              <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-primary to-orange-600 bg-clip-text text-transparent mb-2">
                {stat.value}
              </div>
              <div className="text-gray-600 font-semibold">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
