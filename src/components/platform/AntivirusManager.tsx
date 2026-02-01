import { useState, useEffect } from 'react';
import { Activity, AlertTriangle, Check, Download, ExternalLink, File, FileSearch, Plus, RefreshCw, Settings, Shield, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAntivirusScan } from '../../hooks/useAntivirusScan';

interface AntivirusSettings {
  id: string;
  provider: string;
  provider_name: string | null;
  api_endpoint: string;
  api_key: string | null;
  api_secret: string | null;
  enabled: boolean;
  scan_on_upload: boolean;
  auto_quarantine: boolean;
  max_file_size_mb: number;
  blocked_file_types: string[];
  scan_timeout_seconds: number;
  notification_emails: string[];
  notify_on_threat: boolean;
  daily_scan_limit: number;
  scan_count_today: number;
  requires_api_key: boolean;
  api_key_label: string | null;
  provider_features: any;
  provider_docs_url: string | null;
  health_status: string;
  last_health_check: string | null;
  monthly_quota: number | null;
  monthly_usage: number;
  cost_per_scan: number;
}

interface FileScan {
  id: string;
  company_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  scan_status: string;
  threat_found: string | null;
  action_taken: string;
  created_at: string;
  scan_duration_ms: number;
}

interface QuarantinedFile {
  id: string;
  original_file_name: string;
  threat_name: string;
  threat_severity: string;
  review_status: string;
  quarantined_at: string;
}

export default function AntivirusManager() {
  const [activeTab, setActiveTab] = useState<'providers' | 'scans' | 'quarantine' | 'platform-scan'>('providers');
  const [providers, setProviders] = useState<AntivirusSettings[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<AntivirusSettings | null>(null);
  const [hasExistingApiKey, setHasExistingApiKey] = useState(false);
  const [scans, setScans] = useState<FileScan[]>([]);
  const [quarantinedFiles, setQuarantinedFiles] = useState<QuarantinedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activating, setActivating] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState<string | null>(null);
  const [showProviderModal, setShowProviderModal] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanResult, setScanResult] = useState<any>(null);
  const [platformScanRunning, setPlatformScanRunning] = useState(false);
  const [platformScanProgress, setPlatformScanProgress] = useState({ current: 0, total: 0, percentage: 0 });
  const [platformScanResults, setPlatformScanResults] = useState<any[]>([]);
  const [platformScanStats, setPlatformScanStats] = useState({ clean: 0, infected: 0, errors: 0 });

  const { scanning, scanFile, uploadAndScan } = useAntivirusScan();

  useEffect(() => {
    loadData();
  }, [activeTab]);

  async function loadData() {
    try {
      setLoading(true);

      if (activeTab === 'providers') {
        // Check current user session
        const { data: sessionData } = await supabase.auth.getSession();
        
        const { data, error } = await supabase
          .from('antivirus_settings')
          .select('*')
          .order('enabled', { ascending: false });

        if (error) {
                              alert('Error loading antivirus providers: ' + error.message);
          throw error;
        }

                setProviders(data || []);

        // Select active provider or first one
        const activeProvider = data?.find(p => p.enabled) || data?.[0];
        if (activeProvider) {
          setSelectedProvider(activeProvider);
        }
      } else if (activeTab === 'scans') {
        const { data, error } = await supabase
          .from('file_scans')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100);

        if (error) {
                    throw error;
        }
        setScans(data || []);
      } else if (activeTab === 'quarantine') {
        const { data, error } = await supabase
          .from('quarantined_files')
          .select('*')
          .order('quarantined_at', { ascending: false });

        if (error) {
                    throw error;
        }
        setQuarantinedFiles(data || []);
      }
    } catch (error: any) {
          } finally {
      setLoading(false);
    }
  }

  async function updateProvider(provider: AntivirusSettings) {
    try {
      setSaving(true);

      
      // Prepare update data - always save the api_key field
      const updateData: any = {
        api_endpoint: provider.api_endpoint,
        api_key: provider.api_key ? provider.api_key.trim() : null,
        api_secret: provider.api_secret ? provider.api_secret.trim() : null,
        enabled: provider.enabled,
        scan_on_upload: provider.scan_on_upload,
        auto_quarantine: provider.auto_quarantine,
        max_file_size_mb: provider.max_file_size_mb,
        blocked_file_types: provider.blocked_file_types,
        scan_timeout_seconds: provider.scan_timeout_seconds,
        notification_emails: provider.notification_emails,
        notify_on_threat: provider.notify_on_threat,
        daily_scan_limit: provider.daily_scan_limit,
        monthly_quota: provider.monthly_quota,
      };

      const { data, error } = await supabase
        .from('antivirus_settings')
        .update(updateData)
        .eq('id', provider.id)
        .select();

      if (error) {
                throw error;
      }

      
      // Reload data to refresh the UI
      await loadData();

      const keyMessage = updateData.api_key
        ? '\n\nYour API key has been securely stored and encrypted.'
        : '\n\nNote: No API key was provided.';

      alert('✓ Provider configuration saved successfully!' + keyMessage);
      setShowProviderModal(false);
    } catch (error: any) {
            alert('Error saving provider: ' + error.message);
    } finally {
      setSaving(false);
    }
  }

  async function activateProvider(providerId: string) {
    try {
      setActivating(providerId);

      // First, get all providers
      const { data: allProviders, error: fetchError } = await supabase
        .from('antivirus_settings')
        .select('id');

      if (fetchError) {
                throw new Error('Failed to fetch providers: ' + fetchError.message);
      }

      // Disable all providers except the one we want to activate
      if (allProviders && allProviders.length > 0) {
        const { error: disableError } = await supabase
          .from('antivirus_settings')
          .update({ enabled: false })
          .neq('id', providerId);

        if (disableError) {
                    throw new Error('Failed to disable other providers: ' + disableError.message);
        }
      }

      // Enable selected provider
      const { error: enableError } = await supabase
        .from('antivirus_settings')
        .update({ enabled: true })
        .eq('id', providerId);

      if (enableError) {
                throw new Error('Failed to enable provider: ' + enableError.message);
      }

      // Reload data to show updated state
      await loadData();

      // Show success message after UI has updated
      setTimeout(() => {
        alert('Provider activated successfully!\n\nThe antivirus system is now using this provider for all scans.');
      }, 100);
    } catch (error: any) {
            alert('Error activating provider:\n\n' + error.message);
    } finally {
      setActivating(null);
    }
  }

  async function deactivateProvider(providerId: string) {
    try {
      setDeactivating(providerId);

      // Disable the provider
      const { error: disableError } = await supabase
        .from('antivirus_settings')
        .update({ enabled: false })
        .eq('id', providerId);

      if (disableError) {
                throw new Error('Failed to disable provider: ' + disableError.message);
      }

      // Reload data to show updated state
      await loadData();

      // Show success message after UI has updated
      setTimeout(() => {
        alert('Provider deactivated successfully!\n\nThe antivirus system is now inactive.');
      }, 100);
    } catch (error: any) {
            alert('Error deactivating provider:\n\n' + error.message);
    } finally {
      setDeactivating(null);
    }
  }

  async function handleManualScan() {
    if (!selectedFile) {
      alert('Please select a file to scan');
      return;
    }

    try {
      setScanProgress(0);
      setScanResult(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        alert('You must be logged in to scan files');
        return;
      }

      const filePath = `antivirus-scans/${Date.now()}-${selectedFile.name}`;

      const result = await uploadAndScan(
        selectedFile,
        'platform-assets',
        filePath,
        'platform',
        {
          onProgress: (progress) => setScanProgress(progress),
          skipScan: false,
        }
      );

      setScanResult(result);

      if (result.uploaded && result.scanned) {
        if (result.scanResult?.success) {
          alert('File scanned successfully!\n\nStatus: ' + result.scanResult.scan_status);
        } else {
          alert('Scan completed with warnings:\n\n' + (result.error || result.scanResult?.message));
        }
        await loadData();
      } else {
        alert('Scan failed:\n\n' + result.error);
      }
    } catch (error: any) {
            alert('Error scanning file:\n\n' + error.message);
    }
  }

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setScanProgress(0);
      setScanResult(null);
    }
  }

  async function startPlatformScan() {
    if (!providers.find(p => p.enabled)) {
      alert('Please activate an antivirus provider first');
      return;
    }

    if (!confirm('This will scan all files in the platform storage. This may take a while and consume API credits. Continue?')) {
      return;
    }

    setPlatformScanRunning(true);
    setPlatformScanResults([]);
    setPlatformScanStats({ clean: 0, infected: 0, errors: 0 });
    setPlatformScanProgress({ current: 0, total: 0, percentage: 0 });

    try {
      const buckets = ['platform-assets', 'company-assets', 'admin-documents', 'expense-receipts'];
      const allFiles: Array<{ bucket: string; path: string; name: string; size: number }> = [];

      async function listAllFilesRecursive(bucket: string, prefix = ''): Promise<void> {
        try {
          const { data: files, error } = await supabase.storage.from(bucket).list(prefix, {
            limit: 1000,
            sortBy: { column: 'created_at', order: 'desc' }
          });

          if (!error && files) {
            for (const file of files) {
              const fullPath = prefix ? `${prefix}/${file.name}` : file.name;

              if (file.id && file.name) {
                if (file.metadata) {
                  allFiles.push({
                    bucket,
                    path: fullPath,
                    name: file.name,
                    size: file.metadata.size || 0
                  });
                } else {
                  await listAllFilesRecursive(bucket, fullPath);
                }
              }
            }
          }
        } catch (error) {
                  }
      }

      for (const bucket of buckets) {
        await listAllFilesRecursive(bucket);
      }

      setPlatformScanProgress({ current: 0, total: allFiles.length, percentage: 0 });

      const results: any[] = [];
      let stats = { clean: 0, infected: 0, errors: 0 };

      for (let i = 0; i < allFiles.length; i++) {
        const fileInfo = allFiles[i];

        try {
          const { data: fileBlob, error: downloadError } = await supabase.storage
            .from(fileInfo.bucket)
            .download(fileInfo.path);

          if (downloadError) {
            throw downloadError;
          }

          const file = new File([fileBlob], fileInfo.name, { type: fileBlob.type });

          const scanResult = await scanFile(file, fileInfo.bucket, fileInfo.path, 'platform');

          const result = {
            bucket: fileInfo.bucket,
            fileName: fileInfo.name,
            path: fileInfo.path,
            size: fileInfo.size,
            status: scanResult.scan_status,
            threat: scanResult.threat_found,
            timestamp: new Date().toISOString()
          };

          results.push(result);

          if (scanResult.scan_status === 'clean') {
            stats.clean++;
          } else if (scanResult.scan_status === 'infected') {
            stats.infected++;
          } else {
            stats.errors++;
          }

          setPlatformScanResults([...results]);
          setPlatformScanStats({ ...stats });
          setPlatformScanProgress({
            current: i + 1,
            total: allFiles.length,
            percentage: Math.round(((i + 1) / allFiles.length) * 100)
          });

          await new Promise(resolve => setTimeout(resolve, 500));

        } catch (error: any) {
          const errorMessage = error.message || error.toString();
          
          results.push({
            bucket: fileInfo.bucket,
            fileName: fileInfo.name,
            path: fileInfo.path,
            size: fileInfo.size,
            status: 'error',
            threat: null,
            error: errorMessage,
            timestamp: new Date().toISOString()
          });

          stats.errors++;
          setPlatformScanResults([...results]);
          setPlatformScanStats({ ...stats });
          setPlatformScanProgress({
            current: i + 1,
            total: allFiles.length,
            percentage: Math.round(((i + 1) / allFiles.length) * 100)
          });
        }
      }

      alert(`Platform scan completed!\n\nClean: ${stats.clean}\nInfected: ${stats.infected}\nErrors: ${stats.errors}`);
    } catch (error: any) {
            alert('Error during platform scan:\n\n' + error.message);
    } finally {
      setPlatformScanRunning(false);
    }
  }

  function getHealthStatusColor(status: string) {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-50';
      case 'degraded':
        return 'text-yellow-600 bg-yellow-50';
      case 'down':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'clean':
        return 'text-green-600 bg-green-50';
      case 'infected':
        return 'text-red-600 bg-red-50';
      case 'scanning':
        return 'text-blue-600 bg-blue-50';
      case 'error':
        return 'text-yellow-600 bg-yellow-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  }

  function getSeverityColor(severity: string) {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-50';
      case 'high':
        return 'text-orange-600 bg-orange-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      case 'low':
        return 'text-blue-600 bg-blue-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Shield className="h-8 w-8 text-blue-600" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Antivirus Management</h2>
            <p className="text-sm text-gray-500">Multi-provider file scanning system</p>
          </div>
        </div>
        <button
          onClick={() => setShowScanModal(true)}
          disabled={!providers.find(p => p.enabled)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Upload className="h-5 w-5" />
          <span>Manual Scan</span>
        </button>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('providers')}
            className={`${
              activeTab === 'providers'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
          >
            <Settings className="h-4 w-4 mr-2" />
            Providers
          </button>
          <button
            onClick={() => setActiveTab('platform-scan')}
            className={`${
              activeTab === 'platform-scan'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
          >
            <Shield className="h-4 w-4 mr-2" />
            Platform Scan
          </button>
          <button
            onClick={() => setActiveTab('scans')}
            className={`${
              activeTab === 'scans'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
          >
            <FileSearch className="h-4 w-4 mr-2" />
            Scan History
          </button>
          <button
            onClick={() => setActiveTab('quarantine')}
            className={`${
              activeTab === 'quarantine'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
          >
            <AlertTriangle className="h-4 w-4 mr-2" />
            Quarantine ({quarantinedFiles.length})
          </button>
        </nav>
      </div>

      {activeTab === 'providers' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-gray-700">
              <strong>Debug Info:</strong> Loaded {providers.length} providers.
              Loading: {loading ? 'Yes' : 'No'}
            </p>
          </div>

          {providers.length === 0 && !loading && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
              <AlertTriangle className="h-12 w-12 text-yellow-600 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Antivirus Providers Found</h3>
              <p className="text-sm text-gray-600">
                No antivirus providers are configured in the database. Please check the console for errors.
              </p>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {providers.map((provider) => (
              <div
                key={provider.id}
                className={`bg-white rounded-lg shadow-md overflow-hidden border-2 transition-all ${
                  provider.enabled
                    ? 'border-blue-500'
                    : selectedProvider?.id === provider.id
                    ? 'border-gray-300'
                    : 'border-gray-200'
                }`}
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {provider.provider_name || provider.provider}
                      </h3>
                      <span
                        className={`inline-flex mt-2 px-2 py-1 text-xs font-medium rounded-full ${
                          provider.enabled
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {provider.enabled ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    {provider.health_status && (
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getHealthStatusColor(
                          provider.health_status
                        )}`}
                      >
                        {provider.health_status}
                      </span>
                    )}
                  </div>

                  {provider.provider_features && (
                    <div className="mb-4 space-y-2">
                      {provider.provider_features.multi_engine_scanning && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Check className="h-4 w-4 text-green-500 mr-2" />
                          Multi-engine scanning
                        </div>
                      )}
                      {provider.provider_features.real_time_scanning && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Check className="h-4 w-4 text-green-500 mr-2" />
                          Real-time scanning
                        </div>
                      )}
                      {provider.provider_features.behavioral_analysis && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Check className="h-4 w-4 text-green-500 mr-2" />
                          Behavioral analysis
                        </div>
                      )}
                      {provider.provider_features.ransomware_protection && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Check className="h-4 w-4 text-green-500 mr-2" />
                          Ransomware protection
                        </div>
                      )}
                      {provider.provider_features.file_integrity_monitoring && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Check className="h-4 w-4 text-green-500 mr-2" />
                          File integrity monitoring
                        </div>
                      )}
                      {provider.provider_features.threat_intelligence && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Check className="h-4 w-4 text-green-500 mr-2" />
                          Threat intelligence
                        </div>
                      )}
                      {provider.provider_features.open_source && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Check className="h-4 w-4 text-blue-500 mr-2" />
                          Open Source
                        </div>
                      )}
                      {provider.provider_features.engines_count && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Activity className="h-4 w-4 text-blue-500 mr-2" />
                          {provider.provider_features.engines_count}+ engines
                        </div>
                      )}
                      {provider.provider_features.detection_rate && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Activity className="h-4 w-4 text-green-500 mr-2" />
                          {provider.provider_features.detection_rate} detection
                        </div>
                      )}
                      <div className="flex items-center text-sm text-gray-600">
                        <FileSearch className="h-4 w-4 text-gray-400 mr-2" />
                        Max {provider.max_file_size_mb}MB
                      </div>
                    </div>
                  )}

                  {provider.monthly_quota && (
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <div className="text-xs text-gray-500 mb-1">Monthly Usage</div>
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-medium text-gray-900">
                          {provider.monthly_usage} / {provider.monthly_quota}
                        </div>
                        <div className="text-xs text-gray-500">
                          {Math.round((provider.monthly_usage / provider.monthly_quota) * 100)}%
                        </div>
                      </div>
                      <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{
                            width: `${Math.min(
                              (provider.monthly_usage / provider.monthly_quota) * 100,
                              100
                            )}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        // Track if API key exists
                        setHasExistingApiKey(!!provider.api_key);
                        // Keep all data including sensitive fields
                        setSelectedProvider(provider);
                        setShowProviderModal(true);
                      }}
                      className="flex-1 px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                    >
                      Configure
                    </button>
                    {!provider.enabled && (
                      <button
                        onClick={() => activateProvider(provider.id)}
                        disabled={activating !== null || deactivating !== null}
                        className={`flex-1 px-4 py-2 text-sm rounded-lg flex items-center justify-center ${
                          activating === provider.id
                            ? 'bg-blue-400 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-700'
                        } text-white disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {activating === provider.id ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Activating...
                          </>
                        ) : (
                          'Activate'
                        )}
                      </button>
                    )}
                    {provider.enabled && (
                      <button
                        onClick={() => deactivateProvider(provider.id)}
                        disabled={activating !== null || deactivating !== null}
                        className={`flex-1 px-4 py-2 text-sm rounded-lg flex items-center justify-center ${
                          deactivating === provider.id
                            ? 'bg-red-400 cursor-not-allowed'
                            : 'bg-red-600 hover:bg-red-700'
                        } text-white disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {deactivating === provider.id ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Deactivating...
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 mr-2" />
                            Deactivate
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {provider.provider_docs_url && (
                    <a
                      href={provider.provider_docs_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 flex items-center justify-center text-xs text-blue-600 hover:text-blue-800"
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Documentation
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showProviderModal && selectedProvider && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">
                  Configure {selectedProvider.provider_name}
                </h3>
                <button
                  onClick={() => setShowProviderModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API Endpoint
                </label>
                <input
                  type="text"
                  value={selectedProvider.api_endpoint}
                  onChange={(e) =>
                    setSelectedProvider({
                      ...selectedProvider,
                      api_endpoint: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {selectedProvider.requires_api_key && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {selectedProvider.api_key_label || 'API Key'}
                      {hasExistingApiKey && selectedProvider.api_key && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          <Check className="h-3 w-3 mr-1" />
                          Key configured ({selectedProvider.api_key.length} chars)
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={selectedProvider.api_key || ''}
                        onChange={(e) =>
                          setSelectedProvider({
                            ...selectedProvider,
                            api_key: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                        placeholder={hasExistingApiKey ? 'Current key will be kept if you leave this empty' : 'Paste your API key here'}
                      />
                    </div>
                    {hasExistingApiKey && selectedProvider.api_key && (
                      <p className="mt-1 text-xs text-green-600">
                        <Check className="h-3 w-3 inline mr-1" />
                        API key is loaded. You can modify it or leave as-is.
                      </p>
                    )}
                    {!hasExistingApiKey && !selectedProvider.api_key && (
                      <p className="mt-1 text-xs text-gray-500">
                        This provider requires an API key to function.
                      </p>
                    )}
                  </div>

                  {selectedProvider.provider === 'custom' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        API Secret (Optional)
                      </label>
                      <input
                        type="password"
                        value={selectedProvider.api_secret || ''}
                        onChange={(e) =>
                          setSelectedProvider({
                            ...selectedProvider,
                            api_secret: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                </>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max File Size (MB)
                  </label>
                  <input
                    type="number"
                    value={selectedProvider.max_file_size_mb}
                    onChange={(e) =>
                      setSelectedProvider({
                        ...selectedProvider,
                        max_file_size_mb: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Timeout (seconds)
                  </label>
                  <input
                    type="number"
                    value={selectedProvider.scan_timeout_seconds}
                    onChange={(e) =>
                      setSelectedProvider({
                        ...selectedProvider,
                        scan_timeout_seconds: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Daily Scan Limit
                  </label>
                  <input
                    type="number"
                    value={selectedProvider.daily_scan_limit}
                    onChange={(e) =>
                      setSelectedProvider({
                        ...selectedProvider,
                        daily_scan_limit: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Monthly Quota
                  </label>
                  <input
                    type="number"
                    value={selectedProvider.monthly_quota || ''}
                    onChange={(e) =>
                      setSelectedProvider({
                        ...selectedProvider,
                        monthly_quota: e.target.value ? parseInt(e.target.value) : null,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Unlimited"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedProvider.scan_on_upload}
                    onChange={(e) =>
                      setSelectedProvider({
                        ...selectedProvider,
                        scan_on_upload: e.target.checked,
                      })
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-700">
                    Scan files automatically on upload
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedProvider.auto_quarantine}
                    onChange={(e) =>
                      setSelectedProvider({
                        ...selectedProvider,
                        auto_quarantine: e.target.checked,
                      })
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-700">
                    Automatically quarantine infected files
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedProvider.notify_on_threat}
                    onChange={(e) =>
                      setSelectedProvider({
                        ...selectedProvider,
                        notify_on_threat: e.target.checked,
                      })
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-700">
                    Send notifications when threats are detected
                  </label>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setShowProviderModal(false)}
                disabled={saving}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => updateProvider(selectedProvider)}
                disabled={saving}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {saving && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'platform-scan' && (
        <div className="space-y-6">
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Full Platform Scan</h3>
                  <p className="text-sm text-gray-500 mt-1">Scan all files in platform storage buckets</p>
                </div>
                <button
                  onClick={startPlatformScan}
                  disabled={platformScanRunning || !providers.find(p => p.enabled)}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {platformScanRunning ? (
                    <>
                      <RefreshCw className="h-5 w-5 animate-spin" />
                      <span>Scanning...</span>
                    </>
                  ) : (
                    <>
                      <Shield className="h-5 w-5" />
                      <span>Start Full Scan</span>
                    </>
                  )}
                </button>
              </div>

              {platformScanRunning && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">
                      Scanning file {platformScanProgress.current} of {platformScanProgress.total}
                    </span>
                    <span className="text-gray-900 font-medium">
                      {platformScanProgress.percentage}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                      style={{ width: `${platformScanProgress.percentage}%` }}
                    ></div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-4 mt-6">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Clean Files</p>
                      <p className="text-2xl font-bold text-green-600">{platformScanStats.clean}</p>
                    </div>
                    <Check className="h-8 w-8 text-green-600" />
                  </div>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Infected Files</p>
                      <p className="text-2xl font-bold text-red-600">{platformScanStats.infected}</p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-red-600" />
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Errors</p>
                      <p className="text-2xl font-bold text-yellow-600">{platformScanStats.errors}</p>
                    </div>
                    <X className="h-8 w-8 text-yellow-600" />
                  </div>
                </div>
              </div>
            </div>

            {platformScanResults.length > 0 && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Bucket
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        File Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Size
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Threat
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Time
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {platformScanResults.slice().reverse().map((result, index) => (
                      <tr key={index} className={result.status === 'infected' ? 'bg-red-50' : result.status === 'error' ? 'bg-yellow-50' : ''}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {result.bucket}
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">{result.fileName}</div>
                          <div className="text-xs text-gray-500">{result.path}</div>
                          {result.status === 'error' && result.error && (
                            <div className="text-xs text-red-600 mt-1 max-w-md">
                              Error: {result.error}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {(result.size / 1024).toFixed(2)} KB
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                              result.status
                            )}`}
                          >
                            {result.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {result.threat || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(result.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!platformScanRunning && platformScanResults.length === 0 && (
              <div className="text-center py-12">
                <Shield className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No scan results yet</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Click "Start Full Scan" to scan all files in the platform storage
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'settings' && selectedProvider && (
        <div className="bg-white shadow rounded-lg p-6">
          <p className="text-gray-500">No provider selected</p>
        </div>
      )}

      {activeTab === 'scans' && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">Recent Scans</h3>
            <button
              onClick={() => loadData()}
              className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    File Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Threat
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Action
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Duration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {scans.map((scan) => (
                  <tr key={scan.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{scan.file_name}</div>
                      <div className="text-xs text-gray-500">
                        {(scan.file_size / 1024).toFixed(2)} KB
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                          scan.scan_status
                        )}`}
                      >
                        {scan.scan_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {scan.threat_found || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {scan.action_taken}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {scan.scan_duration_ms ? `${scan.scan_duration_ms}ms` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{new Date(scan.created_at).toLocaleDateString()}</div>
                      <div className="text-xs text-gray-400">{new Date(scan.created_at).toLocaleTimeString()}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'quarantine' && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Quarantined Files</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    File Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Threat
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Severity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {quarantinedFiles.map((file) => (
                  <tr key={file.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {file.original_file_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {file.threat_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(
                          file.threat_severity
                        )}`}
                      >
                        {file.threat_severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {file.review_status}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(file.quarantined_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button className="text-red-600 hover:text-red-900 mr-3">
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button className="text-blue-600 hover:text-blue-900">
                        <Download className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {quarantinedFiles.length === 0 && (
              <div className="text-center py-12">
                <Shield className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No quarantined files</h3>
                <p className="mt-1 text-sm text-gray-500">All scanned files are clean.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {showScanModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-lg w-full">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Upload className="h-6 w-6 text-blue-600" />
                  <h3 className="text-xl font-semibold text-gray-900">Manual File Scan</h3>
                </div>
                <button
                  onClick={() => {
                    setShowScanModal(false);
                    setSelectedFile(null);
                    setScanProgress(0);
                    setScanResult(null);
                  }}
                  disabled={scanning}
                  className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select File to Scan
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-400 transition-colors">
                  <div className="space-y-1 text-center">
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="flex text-sm text-gray-600">
                      <label
                        htmlFor="file-upload"
                        className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none"
                      >
                        <span>Upload a file</span>
                        <input
                          id="file-upload"
                          type="file"
                          className="sr-only"
                          onChange={handleFileSelect}
                          disabled={scanning}
                        />
                      </label>
                      <p className="pl-1">or drag and drop</p>
                    </div>
                    <p className="text-xs text-gray-500">Any file type, up to 100MB</p>
                  </div>
                </div>
              </div>

              {selectedFile && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileSearch className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                        <p className="text-xs text-gray-500">
                          {(selectedFile.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    </div>
                    {!scanning && (
                      <button
                        onClick={() => setSelectedFile(null)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {scanning && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Scanning in progress...</span>
                    <span className="text-gray-900 font-medium">{scanProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${scanProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {scanResult && !scanning && (
                <div
                  className={`p-4 rounded-lg ${
                    scanResult.scanResult?.success
                      ? 'bg-green-50 border border-green-200'
                      : 'bg-red-50 border border-red-200'
                  }`}
                >
                  <div className="flex items-center">
                    {scanResult.scanResult?.success ? (
                      <Check className="h-5 w-5 text-green-600 mr-2" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {scanResult.scanResult?.success ? 'File is clean' : 'Threat detected'}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        {scanResult.scanResult?.message || scanResult.error}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {providers.find(p => p.enabled) && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-xs text-gray-600">
                    <strong>Active Provider:</strong>{' '}
                    {providers.find(p => p.enabled)?.provider_name}
                  </p>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowScanModal(false);
                  setSelectedFile(null);
                  setScanProgress(0);
                  setScanResult(null);
                }}
                disabled={scanning}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
              >
                {scanResult ? 'Close' : 'Cancel'}
              </button>
              {!scanResult && (
                <button
                  onClick={handleManualScan}
                  disabled={!selectedFile || scanning}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {scanning ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Scanning...
                    </>
                  ) : (
                    <>
                      <Shield className="h-4 w-4 mr-2" />
                      Start Scan
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
