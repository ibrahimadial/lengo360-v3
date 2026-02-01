import { useState, useEffect } from 'react';
import { X, Info, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface FlashInfoData {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export default function FlashInfo() {
  const [flashInfo, setFlashInfo] = useState<FlashInfoData | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    loadFlashInfo();

    const channel = supabase
      .channel('flash-info-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'flash_infos',
        },
        () => {
          loadFlashInfo();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Ajouter un padding au body quand la flash info est visible
  useEffect(() => {
    if (isVisible && flashInfo) {
      document.body.style.paddingTop = '60px';
    } else {
      document.body.style.paddingTop = '0';
    }

    return () => {
      document.body.style.paddingTop = '0';
    };
  }, [isVisible, flashInfo]);

  const loadFlashInfo = async () => {
    try {
      const { data, error } = await supabase
        .from('flash_infos')
        .select('id, title, message, type')
        .eq('is_active', true)
        .gte('end_date', new Date().toISOString())
        .lte('start_date', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        const dismissedFlashIds = JSON.parse(
          sessionStorage.getItem('dismissedFlashInfos') || '[]'
        );

        if (!dismissedFlashIds.includes(data.id)) {
          setFlashInfo(data);
          setIsVisible(true);
        }
      } else {
        setFlashInfo(null);
        setIsVisible(false);
      }
    } catch (error) {
          }
  };

  const handleClose = () => {
    if (flashInfo) {
      const dismissedFlashIds = JSON.parse(
        sessionStorage.getItem('dismissedFlashInfos') || '[]'
      );
      dismissedFlashIds.push(flashInfo.id);
      sessionStorage.setItem('dismissedFlashInfos', JSON.stringify(dismissedFlashIds));
      setIsVisible(false);
    }
  };

  if (!isVisible || !flashInfo) return null;

  const getIcon = () => {
    switch (flashInfo.type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-white" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-white" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-white" />;
      default:
        return <Info className="w-5 h-5 text-white" />;
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50 shadow-lg" style={{ backgroundColor: '#2362B0' }}>
      <div className="mx-auto px-4 py-2 relative">
        <div className="flex items-center justify-center gap-3 pr-8">
          {getIcon()}
          <div className="flex-1 min-w-0 text-center">
            <h3 className="font-semibold text-white text-sm">
              {flashInfo.title}
            </h3>
            <p className="text-white text-sm opacity-90">
              {flashInfo.message}
            </p>
          </div>
        </div>
        <button
          onClick={handleClose}
          className="absolute top-1/2 right-4 -translate-y-1/2 text-white hover:bg-white/10 rounded-full p-1 transition-all flex-shrink-0"
          title="Fermer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
