import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Settings, AlertTriangle } from 'lucide-react';

interface MaintenanceModeProps {
  children: React.ReactNode;
}

export default function MaintenanceMode({ children }: MaintenanceModeProps) {
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [platformLogo, setPlatformLogo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkMaintenanceMode();
  }, []);

  const checkMaintenanceMode = async () => {
    try {
      const isPortalRoute = window.location.pathname.startsWith('/portal');

      if (isPortalRoute) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('platform_settings')
        .select('maintenance_mode, maintenance_message, platform_logo_url')
        .maybeSingle();

      if (error) {
        setLoading(false);
        return;
      }

      if (data?.maintenance_mode) {
        setIsMaintenanceMode(true);
        setMaintenanceMessage(data.maintenance_message || 'Notre site est actuellement en maintenance. Nous serons de retour bientôt.');
        setPlatformLogo(data.platform_logo_url || null);
      }

      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-blue-600 rounded-full animate-pulse mx-auto mb-4 flex items-center justify-center">
            <span className="text-white font-bold text-2xl">L</span>
          </div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (isMaintenanceMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center px-4">
        <div className="max-w-2xl w-full">
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 text-center">
            <div className="mb-8">
              {platformLogo ? (
                <div className="mb-6 flex justify-center">
                  <img
                    src={platformLogo}
                    alt="Platform Logo"
                    className="max-h-16 max-w-[200px] object-contain"
                  />
                </div>
              ) : (
                <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-100 rounded-full mb-6">
                  <Settings className="h-10 w-10 text-blue-600 animate-spin" style={{ animationDuration: '3s' }} />
                </div>
              )}
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Maintenance en cours
              </h1>
              <div className="flex items-center justify-center gap-2 text-yellow-600 mb-6">
                <AlertTriangle className="h-5 w-5" />
                <span className="font-medium">Site temporairement indisponible</span>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <p className="text-gray-700 text-lg leading-relaxed">
                {maintenanceMessage}
              </p>
            </div>

            <div className="space-y-4">
              <p className="text-gray-600">
                Nous effectuons actuellement des opérations de maintenance pour améliorer votre expérience.
              </p>
              <p className="text-sm text-gray-500">
                Merci de votre patience et de votre compréhension.
              </p>
            </div>

            <div className="mt-8 pt-8 border-t border-gray-200">
              <p className="text-sm text-gray-500">
                Pour toute urgence, veuillez nous contacter à{' '}
                <a href="mailto:support@lengo360.com" className="text-blue-600 hover:text-blue-700 font-medium">
                  support@lengo360.com
                </a>
              </p>
            </div>
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={() => window.location.reload()}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm hover:underline"
            >
              Rafraîchir la page
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
