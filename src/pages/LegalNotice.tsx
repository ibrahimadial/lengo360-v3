import { ArrowLeft } from 'lucide-react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';

export default function LegalNotice() {
  return (
    <div className="min-h-screen bg-gray-50">
      <TrackingScripts />
      <Header />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <button
          onClick={() => window.history.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-primary transition mb-8"
        >
          <ArrowLeft size={20} />
          Retour
        </button>

        <h1 className="text-4xl font-bold text-dark mb-8">Mentions Légales</h1>

        <div className="bg-white rounded-xl shadow-sm p-8 space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">1. Éditeur du site</h2>
            <div className="text-gray-700 space-y-2">
              <p><strong>Raison sociale :</strong> EASY LINK GUINEA</p>
              <p><strong>Forme juridique :</strong> Société à Responsabilité Limitée (SARL)</p>
              <p><strong>Adresse du siège social :</strong> Conakry, Guinée</p>
              <p><strong>Email :</strong> contact@lengo360.com</p>
              <p><strong>Téléphone :</strong> +224 626 30 39 13</p>
              <p><strong>Directeur de la publication :</strong> Représentant légal de EASY LINK GUINEA</p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">2. Hébergement</h2>
            <div className="text-gray-700 space-y-2">
              <p><strong>Hébergeur :</strong> DigitalOcean, LLC</p>
              <p><strong>Adresse :</strong> 101 Avenue of the Americas, 10th Floor, New York, NY 10013, USA</p>
              <p><strong>Site web :</strong> <a href="https://www.digitalocean.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">https://www.digitalocean.com</a></p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">3. Propriété intellectuelle</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                L'ensemble des contenus présents sur le site Lengo 360 (textes, images, logos, graphismes, vidéos, etc.)
                est la propriété exclusive de EASY LINK GUINEA ou de ses partenaires et est protégé par les lois
                relatives à la propriété intellectuelle.
              </p>
              <p>
                Toute reproduction, représentation, modification, publication, adaptation totale ou partielle des
                éléments du site, quel que soit le moyen ou le procédé utilisé, est interdite sans l'autorisation
                écrite préalable de EASY LINK GUINEA.
              </p>
              <p>
                La marque "Lengo 360" et le logo associé sont des marques déposées appartenant à EASY LINK GUINEA.
                Toute reproduction ou utilisation non autorisée de ces marques est strictement interdite.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">4. Données personnelles</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Conformément au Règlement Général sur la Protection des Données (RGPD) et aux lois applicables en
                matière de protection des données personnelles, vous disposez d'un droit d'accès, de rectification,
                de suppression et d'opposition aux données vous concernant.
              </p>
              <p>
                Pour exercer ces droits ou pour toute question relative au traitement de vos données personnelles,
                vous pouvez nous contacter à l'adresse : <a href="mailto:privacy@lengo360.com" className="text-primary hover:underline">privacy@lengo360.com</a>
              </p>
              <p>
                Pour plus d'informations sur la collecte et le traitement de vos données, veuillez consulter notre
                <a href="/privacy-policy" className="text-primary hover:underline ml-1">Politique de confidentialité</a>.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">5. Cookies</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Le site Lengo 360 utilise des cookies pour améliorer l'expérience utilisateur et analyser le trafic.
                En poursuivant votre navigation sur ce site, vous acceptez l'utilisation de cookies.
              </p>
              <p>
                Vous pouvez à tout moment désactiver les cookies depuis les paramètres de votre navigateur.
                Cependant, certaines fonctionnalités du site peuvent être limitées.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">6. Limitation de responsabilité</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                EASY LINK GUINEA s'efforce d'assurer l'exactitude et la mise à jour des informations diffusées sur
                le site Lengo 360. Toutefois, elle ne peut garantir l'exactitude, la précision ou l'exhaustivité
                des informations mises à disposition.
              </p>
              <p>
                EASY LINK GUINEA ne saurait être tenue responsable des erreurs, d'une absence de disponibilité des
                informations ou de tout dommage résultant de l'utilisation ou de l'impossibilité d'utiliser le site.
              </p>
              <p>
                L'utilisateur est seul responsable de l'utilisation qu'il fait des informations et contenus présents
                sur le site.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">7. Liens hypertextes</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Le site Lengo 360 peut contenir des liens hypertextes vers d'autres sites internet. EASY LINK GUINEA
                n'exerce aucun contrôle sur ces sites et décline toute responsabilité quant à leur contenu.
              </p>
              <p>
                La création de liens hypertextes vers le site Lengo 360 nécessite l'autorisation préalable écrite
                de EASY LINK GUINEA.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">8. Droit applicable et juridiction</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Les présentes mentions légales sont régies par le droit guinéen. Tout litige relatif à l'utilisation
                du site Lengo 360 sera soumis à la compétence exclusive des tribunaux de Conakry, Guinée.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">9. Contact</h2>
            <div className="text-gray-700 space-y-2">
              <p>Pour toute question ou réclamation concernant le site, vous pouvez nous contacter :</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Par email : <a href="mailto:contact@lengo360.com" className="text-primary hover:underline">contact@lengo360.com</a></li>
                <li>Par téléphone : +224 626 30 39 13</li>
                <li>Par courrier : EASY LINK GUINEA, Conakry, Guinée</li>
              </ul>
            </div>
          </section>

          <div className="mt-12 pt-8 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
