import { CheckCircle } from 'lucide-react';

export default function PusherSettings() {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center gap-3 mb-6">
        <CheckCircle className="w-6 h-6 text-green-600" />
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Notifications en Temps Réel</h2>
          <p className="text-sm text-gray-600">Système de notifications activé automatiquement</p>
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-green-900 mb-2">
              Supabase Realtime activé
            </h3>
            <p className="text-sm text-green-800 mb-3">
              Votre système de notifications fonctionne automatiquement grâce à Supabase Realtime.
              Aucune configuration supplémentaire n'est nécessaire.
            </p>
            <ul className="text-sm text-green-800 space-y-1 ml-4">
              <li>✓ Notifications instantanées</li>
              <li>✓ Connexion sécurisée</li>
              <li>✓ Synchronisation automatique</li>
              <li>✓ Aucun coût additionnel</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-medium text-gray-900 mb-2">Comment ça fonctionne ?</h3>
        <p className="text-sm text-gray-600">
          Les notifications sont envoyées en temps réel via Supabase Realtime dès qu'un événement important se produit :
        </p>
        <ul className="text-sm text-gray-600 mt-2 space-y-1 ml-4">
          <li>• Nouveau devis ou facture</li>
          <li>• Paiement reçu</li>
          <li>• Tâche assignée</li>
          <li>• Message reçu</li>
          <li>• Et bien plus...</li>
        </ul>
      </div>
    </div>
  );
}
