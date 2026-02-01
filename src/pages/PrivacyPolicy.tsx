import { ArrowLeft } from 'lucide-react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';

export default function PrivacyPolicy() {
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

        <h1 className="text-4xl font-bold text-dark mb-8">Politique de Confidentialité</h1>

        <div className="bg-white rounded-xl shadow-sm p-8 space-y-8">
          <section>
            <div className="text-gray-700 space-y-4">
              <p>
                Chez Lengo 360, nous accordons une grande importance à la protection de vos données personnelles.
                Cette politique de confidentialité explique comment nous collectons, utilisons, partageons et
                protégeons vos informations lorsque vous utilisez notre plateforme.
              </p>
              <p>
                En utilisant Lengo 360, vous acceptez les pratiques décrites dans cette politique. Si vous n'êtes
                pas d'accord avec ces pratiques, veuillez ne pas utiliser notre plateforme.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">1. Responsable du traitement des données</h2>
            <div className="text-gray-700 space-y-2">
              <p><strong>EASY LINK GUINEA</strong></p>
              <p>Adresse : Conakry, Guinée</p>
              <p>Email : <a href="mailto:privacy@lengo360.com" className="text-primary hover:underline">privacy@lengo360.com</a></p>
              <p>Téléphone : +224 626 30 39 13</p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">2. Données collectées</h2>
            <div className="text-gray-700 space-y-4">
              <h3 className="text-xl font-semibold text-dark mt-4 mb-2">2.1 Données d'identification</h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Nom et prénom</li>
                <li>Adresse email</li>
                <li>Numéro de téléphone</li>
                <li>Informations sur l'entreprise (nom, adresse, SIRET/NIF, secteur d'activité)</li>
              </ul>

              <h3 className="text-xl font-semibold text-dark mt-4 mb-2">2.2 Données de connexion</h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Adresse IP</li>
                <li>Type de navigateur et appareil</li>
                <li>Dates et heures de connexion</li>
                <li>Pages consultées</li>
              </ul>

              <h3 className="text-xl font-semibold text-dark mt-4 mb-2">2.3 Données d'utilisation</h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Données relatives à vos clients et prospects</li>
                <li>Factures, devis et commandes</li>
                <li>Données comptables et financières</li>
                <li>Documents et fichiers téléchargés</li>
                <li>Communications et messages échangés via la plateforme</li>
              </ul>

              <h3 className="text-xl font-semibold text-dark mt-4 mb-2">2.4 Données de paiement</h3>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Informations de facturation</li>
                <li>Historique des transactions (les données bancaires sont traitées par nos prestataires de paiement sécurisés)</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">3. Finalités du traitement</h2>
            <div className="text-gray-700 space-y-4">
              <p>Nous collectons et traitons vos données personnelles pour les finalités suivantes :</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Fourniture du service :</strong> Création et gestion de votre compte, accès aux fonctionnalités de la plateforme</li>
                <li><strong>Gestion de la relation client :</strong> Support technique, réponses à vos demandes, communication de mises à jour</li>
                <li><strong>Facturation et paiement :</strong> Traitement des abonnements et paiements</li>
                <li><strong>Amélioration du service :</strong> Analyse de l'utilisation pour améliorer nos fonctionnalités</li>
                <li><strong>Sécurité :</strong> Protection contre la fraude et les accès non autorisés</li>
                <li><strong>Obligations légales :</strong> Conformité avec les réglementations fiscales et comptables</li>
                <li><strong>Marketing :</strong> Envoi d'informations sur nos services (avec votre consentement)</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">4. Base légale du traitement</h2>
            <div className="text-gray-700 space-y-4">
              <p>Nous traitons vos données personnelles sur les bases légales suivantes :</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Exécution du contrat :</strong> Pour fournir les services que vous avez souscrits</li>
                <li><strong>Obligation légale :</strong> Pour respecter nos obligations fiscales et comptables</li>
                <li><strong>Consentement :</strong> Pour les communications marketing (révocable à tout moment)</li>
                <li><strong>Intérêt légitime :</strong> Pour améliorer nos services et assurer la sécurité de la plateforme</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">5. Partage des données</h2>
            <div className="text-gray-700 space-y-4">
              <p>Nous ne vendons jamais vos données personnelles. Nous pouvons partager vos données avec :</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Prestataires de services :</strong> Hébergement (DigitalOcean), paiement, envoi d'emails et SMS</li>
                <li><strong>Partenaires commerciaux :</strong> Uniquement si vous utilisez nos fonctionnalités de mise en relation (réseau d'entreprises)</li>
                <li><strong>Autorités compétentes :</strong> En cas d'obligation légale ou de demande judiciaire</li>
              </ul>
              <p>
                Tous nos prestataires sont tenus par des obligations contractuelles strictes de confidentialité et
                ne peuvent utiliser vos données qu'aux fins pour lesquelles nous les leur communiquons.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">6. Transfert de données hors de la Guinée</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Certains de nos prestataires (notamment DigitalOcean pour l'hébergement) sont situés en dehors de la Guinée.
                Nous veillons à ce que ces transferts soient encadrés par des garanties appropriées (clauses contractuelles
                types, certifications) pour assurer un niveau de protection adéquat de vos données.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">7. Durée de conservation</h2>
            <div className="text-gray-700 space-y-4">
              <p>Nous conservons vos données personnelles pendant les durées suivantes :</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Données de compte :</strong> Tant que votre compte est actif, puis 3 ans après la résiliation</li>
                <li><strong>Données de facturation :</strong> 10 ans conformément aux obligations légales</li>
                <li><strong>Données de connexion :</strong> 12 mois</li>
                <li><strong>Données marketing :</strong> 3 ans à compter de votre dernier contact ou retrait du consentement</li>
              </ul>
              <p>
                Au-delà de ces durées, vos données sont supprimées ou anonymisées, sauf si leur conservation est
                nécessaire pour des raisons légales ou contentieuses.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">8. Vos droits</h2>
            <div className="text-gray-700 space-y-4">
              <p>Conformément au RGPD et aux lois applicables, vous disposez des droits suivants :</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Droit d'accès :</strong> Obtenir une copie de vos données personnelles</li>
                <li><strong>Droit de rectification :</strong> Corriger les données inexactes ou incomplètes</li>
                <li><strong>Droit à l'effacement :</strong> Demander la suppression de vos données dans certains cas</li>
                <li><strong>Droit à la limitation :</strong> Limiter le traitement de vos données dans certaines situations</li>
                <li><strong>Droit à la portabilité :</strong> Récupérer vos données dans un format structuré</li>
                <li><strong>Droit d'opposition :</strong> Vous opposer au traitement de vos données pour des raisons légitimes</li>
                <li><strong>Droit de retirer votre consentement :</strong> À tout moment pour les traitements basés sur le consentement</li>
              </ul>
              <p className="mt-4">
                Pour exercer ces droits, contactez-nous à : <a href="mailto:privacy@lengo360.com" className="text-primary hover:underline">privacy@lengo360.com</a>
              </p>
              <p>
                Nous nous engageons à répondre à votre demande dans un délai d'un mois. En cas de demande complexe,
                ce délai peut être prolongé de deux mois.
              </p>
              <p>
                Vous avez également le droit d'introduire une réclamation auprès de l'autorité de protection des
                données compétente si vous estimez que vos droits n'ont pas été respectés.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">9. Sécurité des données</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Nous mettons en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos
                données contre la perte, l'utilisation abusive, l'accès non autorisé, la divulgation, l'altération
                ou la destruction :
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Chiffrement des données en transit (HTTPS/SSL) et au repos</li>
                <li>Authentification forte et gestion des accès</li>
                <li>Sauvegardes régulières</li>
                <li>Surveillance et détection des incidents de sécurité</li>
                <li>Formation de nos équipes aux bonnes pratiques de sécurité</li>
              </ul>
              <p>
                Toutefois, aucune transmission de données sur Internet ne peut être garantie comme totalement sécurisée.
                Vous reconnaissez et acceptez que toute transmission de données se fait à vos propres risques.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">10. Cookies et technologies similaires</h2>
            <div className="text-gray-700 space-y-4">
              <p>Notre site utilise des cookies pour :</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Cookies essentiels :</strong> Nécessaires au fonctionnement du site (authentification, sécurité)</li>
                <li><strong>Cookies de performance :</strong> Pour analyser l'utilisation du site et améliorer nos services</li>
                <li><strong>Cookies fonctionnels :</strong> Pour mémoriser vos préférences</li>
              </ul>
              <p>
                Vous pouvez gérer vos préférences de cookies via les paramètres de votre navigateur. Notez que la
                désactivation de certains cookies peut affecter le fonctionnement de la plateforme.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">11. Données des mineurs</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Notre service est destiné aux professionnels et entreprises. Nous ne collectons pas sciemment de
                données personnelles de personnes de moins de 18 ans. Si vous pensez que nous avons collecté par
                erreur des données d'un mineur, veuillez nous contacter immédiatement.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">12. Modifications de la politique de confidentialité</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Nous nous réservons le droit de modifier cette politique de confidentialité à tout moment. Toute
                modification sera publiée sur cette page avec une date de mise à jour révisée.
              </p>
              <p>
                Si les modifications sont importantes, nous vous en informerons par email ou via une notification
                sur la plateforme. Nous vous encourageons à consulter régulièrement cette page pour rester informé
                de nos pratiques en matière de protection des données.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-dark mb-4">13. Contact</h2>
            <div className="text-gray-700 space-y-4">
              <p>
                Pour toute question concernant cette politique de confidentialité ou le traitement de vos données
                personnelles, vous pouvez nous contacter :
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Par email : <a href="mailto:privacy@lengo360.com" className="text-primary hover:underline">privacy@lengo360.com</a></li>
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
