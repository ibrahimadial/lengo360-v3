import React, { useState, useEffect } from 'react';
import { AlertCircle, ArrowRight, CheckCircle, Database, Download, Eye, File, FileCheck, FileSpreadsheet, FileText, Loader, Sparkles, Upload, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { importTemplates, downloadCSVTemplate, parseCSV, validateRow, type ImportTemplate, type MappingRule } from '../../utils/importTemplates';

interface DataImport {
  id: string;
  source_system: string;
  data_type: string;
  file_name: string;
  total_rows: number;
  successful_rows: number;
  failed_rows: number;
  status: string;
  error_log: any[];
  import_summary: any;
  created_at: string;
  imported_by: string;
}

export default function DataImportManager() {
  const { user } = useAuth();
  const [step, setStep] = useState<'select' | 'upload' | 'map' | 'preview' | 'import' | 'complete'>('select');
  const [sourceSystem, setSourceSystem] = useState<'odoo' | 'dolibarr' | 'sage' | 'other'>('other');
  const [dataType, setDataType] = useState<string>('customers');
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<string[][] | null>(null);
  const [columnMapping, setColumnMapping] = useState<Record<string, number>>({});
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [validationResults, setValidationResults] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<any>(null);
  const [importHistory, setImportHistory] = useState<DataImport[]>([]);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchImportHistory();
    }
  }, [user]);

  async function fetchProfile() {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user?.id)
      .single();
    setProfile(data);
  }

  async function fetchImportHistory() {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user?.id)
      .single();

    if (profileData?.company_id) {
      const { data } = await supabase
        .from('data_imports')
        .select('*')
        .eq('company_id', profileData.company_id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (data) setImportHistory(data);
    }
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = event.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const parsed = parseCSV(content);
      setParsedData(parsed);

      if (parsed.length > 0) {
        const headers = parsed[0];
        const template = importTemplates[dataType];
        const autoMapping: Record<string, number> = {};

        template.fields.forEach((field) => {
          const headerIndex = headers.findIndex(h =>
            h.toLowerCase().trim() === field.label.toLowerCase().trim() ||
            h.toLowerCase().trim() === field.name.toLowerCase().trim()
          );
          if (headerIndex !== -1) {
            autoMapping[field.name] = headerIndex;
          }
        });

        setColumnMapping(autoMapping);
        setStep('map');
      }
    };

    reader.readAsText(uploadedFile);
  };

  const handleGeneratePreview = () => {
    if (!parsedData || parsedData.length < 2) return;

    const template = importTemplates[dataType];
    const headers = parsedData[0];
    const dataRows = parsedData.slice(1);

    const preview: any[] = [];
    const validations: any[] = [];

    dataRows.slice(0, 10).forEach((row, index) => {
      const mappedRow: Record<string, string> = {};

      Object.keys(columnMapping).forEach(fieldName => {
        const columnIndex = columnMapping[fieldName];
        mappedRow[fieldName] = row[columnIndex] || '';
      });

      const validation = validateRow(mappedRow, template);
      preview.push(mappedRow);
      validations.push({ rowIndex: index + 2, ...validation });
    });

    setPreviewData(preview);
    setValidationResults(validations);
    setStep('preview');
  };

  const handleImport = async () => {
    if (!parsedData || !profile?.company_id) return;

    setImporting(true);
    setStep('import');
    setImportProgress(0);

    const template = importTemplates[dataType];
    const dataRows = parsedData.slice(1);
    let successCount = 0;
    let failCount = 0;
    const errors: any[] = [];

    const { data: importRecord } = await supabase
      .from('data_imports')
      .insert({
        company_id: profile.company_id,
        source_system: sourceSystem,
        data_type: dataType,
        file_name: file?.name || 'unknown',
        total_rows: dataRows.length,
        status: 'processing',
        imported_by: user?.id,
        started_at: new Date().toISOString()
      })
      .select()
      .single();

    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i];
      const mappedRow: Record<string, any> = {
        company_id: profile.company_id
      };

      Object.keys(columnMapping).forEach(fieldName => {
        const columnIndex = columnMapping[fieldName];
        let value = row[columnIndex] || '';

        const field = template.fields.find(f => f.name === fieldName);
        if (field?.type === 'number') {
          value = value ? parseFloat(value.replace(/[^0-9.-]/g, '')) : null;
        } else if (field?.type === 'boolean') {
          value = ['true', '1', 'yes', 'oui'].includes(value.toLowerCase());
        }

        mappedRow[fieldName] = value;
      });

      const validation = validateRow(mappedRow, template);

      if (validation.valid) {
        try {
          const tableName = dataType === 'chart_of_accounts' ? 'chart_of_accounts' : dataType;
          const { error } = await supabase
            .from(tableName)
            .insert(mappedRow);

          if (error) {
            failCount++;
            errors.push({ row: i + 2, error: error.message, data: mappedRow });
          } else {
            successCount++;
          }
        } catch (error: any) {
          failCount++;
          errors.push({ row: i + 2, error: error.message, data: mappedRow });
        }
      } else {
        failCount++;
        errors.push({ row: i + 2, errors: validation.errors, data: mappedRow });
      }

      setImportProgress(Math.round(((i + 1) / dataRows.length) * 100));
    }

    if (importRecord) {
      await supabase
        .from('data_imports')
        .update({
          successful_rows: successCount,
          failed_rows: failCount,
          status: failCount === 0 ? 'completed' : (successCount > 0 ? 'partial' : 'failed'),
          error_log: errors,
          import_summary: {
            total: dataRows.length,
            success: successCount,
            failed: failCount,
            successRate: Math.round((successCount / dataRows.length) * 100)
          },
          completed_at: new Date().toISOString()
        })
        .eq('id', importRecord.id);
    }

    setImportResult({
      total: dataRows.length,
      success: successCount,
      failed: failCount,
      errors
    });

    setImporting(false);
    setStep('complete');
    fetchImportHistory();
  };

  const resetImport = () => {
    setStep('select');
    setFile(null);
    setParsedData(null);
    setColumnMapping({});
    setPreviewData([]);
    setValidationResults([]);
    setImportProgress(0);
    setImportResult(null);
  };

  const template = importTemplates[dataType];

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-0">
      <div className="mb-6 sm:mb-8 relative">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 opacity-10 rounded-3xl blur-3xl"></div>
        <div className="relative">
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-3 mb-3">
            <div className="p-2 sm:p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl sm:rounded-2xl shadow-lg">
              <Database className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Import de données
              </h2>
              <p className="text-sm sm:text-base text-gray-600 flex items-center gap-2 flex-wrap">
                <Sparkles className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                <span>Migrez facilement depuis Odoo, Dolibarr, Sage ou tout autre système</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6 sm:mb-8 bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 rounded-xl sm:rounded-2xl shadow-md p-3 sm:p-6 border border-blue-200 overflow-x-auto">
        <div className="flex items-center justify-start sm:justify-between min-w-max sm:min-w-0">
          <div className="flex items-center space-x-2 sm:space-x-6">
            <div className={`flex items-center ${step === 'select' ? 'text-blue-600' : step === 'upload' || step === 'map' || step === 'preview' || step === 'import' || step === 'complete' ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold shadow-lg transition-all text-sm sm:text-base ${step === 'select' ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white scale-110' : step === 'upload' || step === 'map' || step === 'preview' || step === 'import' || step === 'complete' ? 'bg-gradient-to-br from-green-500 to-green-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                1
              </div>
              <span className="ml-1 sm:ml-2 font-semibold text-xs sm:text-base hidden sm:inline">Sélection</span>
              <span className="ml-1 sm:ml-2 font-semibold text-xs sm:text-base sm:hidden">Sél.</span>
            </div>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
            <div className={`flex items-center ${step === 'upload' ? 'text-purple-600' : step === 'map' || step === 'preview' || step === 'import' || step === 'complete' ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold shadow-lg transition-all text-sm sm:text-base ${step === 'upload' ? 'bg-gradient-to-br from-purple-500 to-purple-600 text-white scale-110' : step === 'map' || step === 'preview' || step === 'import' || step === 'complete' ? 'bg-gradient-to-br from-green-500 to-green-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                2
              </div>
              <span className="ml-1 sm:ml-2 font-semibold text-xs sm:text-base">Fichier</span>
            </div>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
            <div className={`flex items-center ${step === 'map' ? 'text-orange-600' : step === 'preview' || step === 'import' || step === 'complete' ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold shadow-lg transition-all text-sm sm:text-base ${step === 'map' ? 'bg-gradient-to-br from-orange-500 to-orange-600 text-white scale-110' : step === 'preview' || step === 'import' || step === 'complete' ? 'bg-gradient-to-br from-green-500 to-green-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                3
              </div>
              <span className="ml-1 sm:ml-2 font-semibold text-xs sm:text-base hidden sm:inline">Mapping</span>
              <span className="ml-1 sm:ml-2 font-semibold text-xs sm:text-base sm:hidden">Map.</span>
            </div>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
            <div className={`flex items-center ${step === 'preview' ? 'text-teal-600' : step === 'import' || step === 'complete' ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold shadow-lg transition-all text-sm sm:text-base ${step === 'preview' ? 'bg-gradient-to-br from-teal-500 to-teal-600 text-white scale-110' : step === 'import' || step === 'complete' ? 'bg-gradient-to-br from-green-500 to-green-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                4
              </div>
              <span className="ml-1 sm:ml-2 font-semibold text-xs sm:text-base hidden sm:inline">Aperçu</span>
              <span className="ml-1 sm:ml-2 font-semibold text-xs sm:text-base sm:hidden">Ap.</span>
            </div>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
            <div className={`flex items-center ${step === 'import' || step === 'complete' ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold shadow-lg transition-all text-sm sm:text-base ${step === 'import' || step === 'complete' ? 'bg-gradient-to-br from-green-500 to-green-600 text-white scale-110' : 'bg-gray-200 text-gray-500'}`}>
                5
              </div>
              <span className="ml-1 sm:ml-2 font-semibold text-xs sm:text-base">Import</span>
            </div>
          </div>
        </div>
      </div>

      {step === 'select' && (
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-8 border-2 border-blue-100">
          <h3 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
              <FileCheck className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <span className="text-base sm:text-2xl">Étape 1: Sélection du type d'import</span>
          </h3>

          <div className="space-y-6 sm:space-y-8">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-3 sm:mb-4">
                Système source
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { value: 'odoo', label: 'Odoo', color: 'from-purple-500 to-purple-600' },
                  { value: 'dolibarr', label: 'Dolibarr', color: 'from-orange-500 to-orange-600' },
                  { value: 'sage', label: 'Sage', color: 'from-green-500 to-green-600' },
                  { value: 'other', label: 'Autre', color: 'from-gray-500 to-gray-600' }
                ].map((system) => (
                  <button
                    key={system.value}
                    onClick={() => setSourceSystem(system.value as any)}
                    className={`p-4 sm:p-6 border-3 rounded-xl sm:rounded-2xl text-center transition-all transform hover:scale-105 ${
                      sourceSystem === system.value
                        ? `border-transparent shadow-2xl bg-gradient-to-br ${system.color}`
                        : 'border-gray-300 hover:border-gray-400 bg-white hover:shadow-lg'
                    }`}
                  >
                    <FileSpreadsheet className={`w-8 h-8 sm:w-10 sm:h-10 mx-auto mb-2 sm:mb-3 ${sourceSystem === system.value ? 'text-white' : 'text-gray-600'}`} />
                    <div className={`font-bold text-sm sm:text-lg ${sourceSystem === system.value ? 'text-white' : 'text-gray-900'}`}>
                      {system.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-3 sm:mb-4">
                Type de données à importer
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {Object.keys(importTemplates).map((type) => {
                  const colors = [
                    'from-blue-500 to-cyan-500',
                    'from-purple-500 to-pink-500',
                    'from-orange-500 to-red-500',
                    'from-green-500 to-teal-500',
                    'from-indigo-500 to-blue-500',
                    'from-rose-500 to-pink-500'
                  ];
                  const colorIndex = Object.keys(importTemplates).indexOf(type) % colors.length;
                  return (
                    <button
                      key={type}
                      onClick={() => setDataType(type)}
                      className={`p-4 sm:p-6 border-3 rounded-xl sm:rounded-2xl text-left transition-all transform hover:scale-105 ${
                        dataType === type
                          ? `border-transparent shadow-2xl bg-gradient-to-br ${colors[colorIndex]}`
                          : 'border-gray-300 hover:border-gray-400 bg-white hover:shadow-lg'
                      }`}
                    >
                      <div className={`font-bold text-base sm:text-lg mb-1 sm:mb-2 ${dataType === type ? 'text-white' : 'text-gray-900'}`}>
                        {importTemplates[type].name}
                      </div>
                      <div className={`text-xs sm:text-sm ${dataType === type ? 'text-white/90' : 'text-gray-600'}`}>
                        {importTemplates[type].fields.length} champs disponibles
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-lg">
              <div className="flex flex-col sm:flex-row items-start">
                <div className="p-2 sm:p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl mb-3 sm:mb-0 sm:mr-4">
                  <Download className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-blue-900 mb-2">
                    Téléchargez le modèle CSV
                  </p>
                  <p className="text-xs sm:text-sm text-blue-800 mb-3 sm:mb-4">
                    Pour faciliter l'import, utilisez notre modèle CSV qui contient les colonnes attendues avec des exemples.
                  </p>
                  <button
                    onClick={() => downloadCSVTemplate(dataType)}
                    className="inline-flex items-center px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm sm:text-base rounded-xl hover:from-blue-700 hover:to-cyan-700 font-semibold shadow-lg transform hover:scale-105 transition-all w-full sm:w-auto justify-center"
                  >
                    <Download className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                    <span className="hidden sm:inline">Télécharger le modèle {importTemplates[dataType].name}</span>
                    <span className="sm:hidden">Télécharger le modèle</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setStep('upload')}
                className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm sm:text-base rounded-xl hover:from-blue-700 hover:to-purple-700 font-bold shadow-xl transform hover:scale-105 transition-all"
              >
                Suivant
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 inline ml-2" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'upload' && (
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-8 border-2 border-purple-100">
          <h3 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
              <Upload className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <span className="text-base sm:text-2xl">Étape 2: Upload du fichier CSV</span>
          </h3>

          <div className="space-y-4 sm:space-y-6">
            <div className="border-4 border-dashed border-purple-300 rounded-xl sm:rounded-2xl p-6 sm:p-12 text-center bg-gradient-to-br from-purple-50 to-pink-50 hover:border-purple-400 transition-all">
              <div className="p-3 sm:p-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl sm:rounded-2xl w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6 shadow-lg">
                <Upload className="w-10 h-10 sm:w-12 sm:h-12 text-white" />
              </div>
              <p className="text-gray-700 mb-4 sm:mb-6 font-semibold text-sm sm:text-lg px-2">
                Glissez-déposez votre fichier CSV ici ou cliquez pour sélectionner
              </p>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="inline-flex items-center px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm sm:text-base rounded-xl hover:from-purple-700 hover:to-pink-700 cursor-pointer font-bold shadow-xl transform hover:scale-105 transition-all"
              >
                <FileText className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                Sélectionner un fichier
              </label>
            </div>

            {file && (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-lg">
                <div className="flex items-center">
                  <div className="p-2 sm:p-3 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl mr-3 sm:mr-4 flex-shrink-0">
                    <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-green-900 text-sm sm:text-lg truncate">{file.name}</p>
                    <p className="text-xs sm:text-sm text-green-700 font-semibold">
                      {(file.size / 1024).toFixed(2)} KB - {parsedData ? parsedData.length - 1 : 0} lignes détectées
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between">
              <button
                onClick={() => setStep('select')}
                className="px-4 sm:px-6 py-2 sm:py-3 border-2 border-gray-300 text-gray-700 text-sm sm:text-base rounded-xl hover:bg-gray-50 font-semibold hover:border-gray-400 transition-all"
              >
                Retour
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'map' && parsedData && (
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-8 border-2 border-orange-100">
          <h3 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
            <div className="p-2 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl">
              <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <span className="text-base sm:text-2xl">Étape 3: Mapping des colonnes</span>
          </h3>

          <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6 font-semibold">
            Associez les colonnes de votre fichier CSV aux champs Lengo360
          </p>

          <div className="space-y-3 sm:space-y-4">
            {template.fields.map((field) => (
              <div key={field.name} className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 p-3 sm:p-4 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-xl border border-orange-200">
                <div className="flex-1">
                  <label className="block text-xs sm:text-sm font-bold text-gray-900">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  <p className="text-xs text-gray-600 font-semibold">{field.type}</p>
                </div>
                <div className="flex-1">
                  <select
                    value={columnMapping[field.name] ?? ''}
                    onChange={(e) => setColumnMapping({
                      ...columnMapping,
                      [field.name]: parseInt(e.target.value)
                    })}
                    className="w-full px-3 sm:px-4 py-2 sm:py-3 border-2 border-orange-300 rounded-xl text-sm sm:text-base focus:ring-2 focus:ring-orange-500 focus:border-orange-500 font-semibold"
                  >
                    <option value="">-- Sélectionner une colonne --</option>
                    {parsedData[0].map((header, index) => (
                      <option key={index} value={index}>
                        {header || `Colonne ${index + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-3 mt-6 sm:mt-8">
            <button
              onClick={() => setStep('upload')}
              className="px-4 sm:px-6 py-2 sm:py-3 border-2 border-gray-300 text-gray-700 text-sm sm:text-base rounded-xl hover:bg-gray-50 font-semibold hover:border-gray-400 transition-all order-2 sm:order-1"
            >
              Retour
            </button>
            <button
              onClick={handleGeneratePreview}
              disabled={Object.keys(columnMapping).length === 0}
              className="px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-orange-600 to-red-600 text-white text-sm sm:text-base rounded-xl hover:from-orange-700 hover:to-red-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed font-bold shadow-xl transform hover:scale-105 transition-all order-1 sm:order-2"
            >
              Générer l'aperçu
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 inline ml-2" />
            </button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-8 border-2 border-teal-100">
          <h3 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
            <div className="p-2 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl">
              <Eye className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <span className="text-base sm:text-2xl">Étape 4: Aperçu et validation</span>
          </h3>

          <div className="mb-4 sm:mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0 mb-4 sm:mb-6">
              <p className="text-sm sm:text-base text-gray-600 font-semibold">
                Aperçu des 10 premières lignes
              </p>
              <div className="flex items-center space-x-3 sm:space-x-6">
                <div className="flex items-center px-3 sm:px-4 py-2 bg-gradient-to-r from-green-100 to-emerald-100 rounded-xl border border-green-300">
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 mr-1 sm:mr-2" />
                  <span className="text-xs sm:text-sm font-bold text-green-900">
                    {validationResults.filter(v => v.valid).length} valides
                  </span>
                </div>
                <div className="flex items-center px-3 sm:px-4 py-2 bg-gradient-to-r from-red-100 to-rose-100 rounded-xl border border-red-300">
                  <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 mr-1 sm:mr-2" />
                  <span className="text-xs sm:text-sm font-bold text-red-900">
                    {validationResults.filter(v => !v.valid).length} erreurs
                  </span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border-2 border-teal-200">
              <table className="min-w-full divide-y divide-teal-200">
                <thead className="bg-gradient-to-r from-teal-500 to-cyan-500">
                  <tr>
                    <th className="px-3 py-3 text-left text-xs font-bold text-white uppercase">
                      #
                    </th>
                    {template.fields.map((field) => (
                      <th key={field.name} className="px-3 py-3 text-left text-xs font-bold text-white uppercase">
                        {field.label}
                      </th>
                    ))}
                    <th className="px-3 py-3 text-left text-xs font-bold text-white uppercase">
                      Statut
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {previewData.map((row, index) => {
                    const validation = validationResults[index];
                    return (
                      <tr key={index} className={!validation.valid ? 'bg-red-50' : index % 2 === 0 ? 'bg-teal-50/30' : 'bg-white'}>
                        <td className="px-3 py-3 text-sm font-bold text-gray-900">
                          {validation.rowIndex}
                        </td>
                        {template.fields.map((field) => (
                          <td key={field.name} className="px-3 py-3 text-sm text-gray-900">
                            {row[field.name] || '-'}
                          </td>
                        ))}
                        <td className="px-3 py-3 text-sm">
                          {validation.valid ? (
                            <CheckCircle className="w-6 h-6 text-green-600" />
                          ) : (
                            <div className="flex items-center">
                              <XCircle className="w-6 h-6 text-red-600 mr-2" />
                              <div className="text-xs text-red-600 font-semibold">
                                {validation.errors[0]}
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {validationResults.some(v => !v.valid) && (
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-xl sm:rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 shadow-lg">
              <div className="flex items-start">
                <div className="p-2 sm:p-3 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl mr-3 sm:mr-4 flex-shrink-0">
                  <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-yellow-900 mb-1 sm:mb-2">
                    Certaines lignes contiennent des erreurs
                  </p>
                  <p className="text-xs sm:text-sm text-yellow-800">
                    Les lignes avec des erreurs seront ignorées lors de l'import. Vous pouvez corriger votre fichier et recommencer.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row justify-between gap-3">
            <button
              onClick={() => setStep('map')}
              className="px-4 sm:px-6 py-2 sm:py-3 border-2 border-gray-300 text-gray-700 text-sm sm:text-base rounded-xl hover:bg-gray-50 font-semibold hover:border-gray-400 transition-all order-2 sm:order-1"
            >
              Retour
            </button>
            <button
              onClick={handleImport}
              className="px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-sm sm:text-base rounded-xl hover:from-teal-700 hover:to-cyan-700 font-bold shadow-xl transform hover:scale-105 transition-all order-1 sm:order-2"
            >
              Lancer l'import
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 inline ml-2" />
            </button>
          </div>
        </div>
      )}

      {step === 'import' && (
        <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-green-100">
          <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl">
              <Loader className="w-6 h-6 text-white animate-spin" />
            </div>
            Étape 5: Import en cours...
          </h3>

          <div className="space-y-6">
            <div className="flex items-center justify-center py-12">
              <div className="relative">
                <Loader className="w-20 h-20 text-green-600 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-yellow-500 animate-pulse" />
                </div>
              </div>
            </div>

            <div className="w-full bg-gray-200 rounded-full h-6 shadow-inner">
              <div
                className="bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 h-6 rounded-full transition-all duration-300 flex items-center justify-center shadow-lg"
                style={{ width: `${importProgress}%` }}
              >
                <span className="text-white text-xs font-bold">{importProgress}%</span>
              </div>
            </div>

            <p className="text-center text-gray-900 font-bold text-xl">
              Import en cours... {importProgress}%
            </p>
          </div>
        </div>
      )}

      {step === 'complete' && importResult && (
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-8 border-2 border-green-100">
          <h3 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
            <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl">
              <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <span className="text-base sm:text-2xl">Import terminé avec succès</span>
          </h3>

          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl sm:rounded-2xl p-4 sm:p-6 text-center shadow-xl transform hover:scale-105 transition-all">
                <div className="text-3xl sm:text-4xl font-black text-white mb-1 sm:mb-2">{importResult.total}</div>
                <div className="text-xs sm:text-sm text-white/90 font-bold uppercase">Lignes traitées</div>
              </div>
              <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl sm:rounded-2xl p-4 sm:p-6 text-center shadow-xl transform hover:scale-105 transition-all">
                <div className="text-3xl sm:text-4xl font-black text-white mb-1 sm:mb-2">{importResult.success}</div>
                <div className="text-xs sm:text-sm text-white/90 font-bold uppercase">Importées avec succès</div>
              </div>
              <div className="bg-gradient-to-br from-red-500 to-rose-500 rounded-xl sm:rounded-2xl p-4 sm:p-6 text-center shadow-xl transform hover:scale-105 transition-all">
                <div className="text-3xl sm:text-4xl font-black text-white mb-1 sm:mb-2">{importResult.failed}</div>
                <div className="text-xs sm:text-sm text-white/90 font-bold uppercase">Erreurs</div>
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div className="border-2 border-gray-200 rounded-xl sm:rounded-2xl p-4 sm:p-6 bg-gradient-to-r from-gray-50 to-slate-50">
                <h4 className="font-bold text-base sm:text-lg mb-3 sm:mb-4 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                  Détails des erreurs
                </h4>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {importResult.errors.slice(0, 20).map((error: any, index: number) => (
                    <div key={index} className="text-xs sm:text-sm bg-red-50 p-2 sm:p-3 rounded-xl border border-red-200">
                      <span className="font-bold text-red-900">Ligne {error.row}:</span>{' '}
                      <span className="text-red-700">{error.error || error.errors?.join(', ')}</span>
                    </div>
                  ))}
                  {importResult.errors.length > 20 && (
                    <p className="text-xs sm:text-sm text-gray-600 italic font-semibold">
                      ... et {importResult.errors.length - 20} autres erreurs
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={resetImport}
                className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm sm:text-base rounded-xl hover:from-blue-700 hover:to-purple-700 font-bold shadow-xl transform hover:scale-105 transition-all"
              >
                Nouvel import
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 inline ml-2" />
              </button>
            </div>
          </div>
        </div>
      )}

      {importHistory.length > 0 && step === 'select' && (
        <div className="mt-6 sm:mt-8 bg-white rounded-xl sm:rounded-2xl shadow-xl p-4 sm:p-8 border-2 border-gray-100">
          <h3 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3">
            <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl">
              <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <span className="text-base sm:text-2xl">Historique des imports</span>
          </h3>

          <div className="overflow-x-auto rounded-xl border-2 border-gray-200 -mx-4 sm:mx-0">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-indigo-500 to-purple-500">
                <tr>
                  <th className="px-2 sm:px-4 py-3 sm:py-4 text-left text-xs font-bold text-white uppercase whitespace-nowrap">
                    Date
                  </th>
                  <th className="px-2 sm:px-4 py-3 sm:py-4 text-left text-xs font-bold text-white uppercase whitespace-nowrap">
                    Système
                  </th>
                  <th className="px-2 sm:px-4 py-3 sm:py-4 text-left text-xs font-bold text-white uppercase whitespace-nowrap hidden sm:table-cell">
                    Type
                  </th>
                  <th className="px-2 sm:px-4 py-3 sm:py-4 text-left text-xs font-bold text-white uppercase whitespace-nowrap hidden lg:table-cell">
                    Fichier
                  </th>
                  <th className="px-2 sm:px-4 py-3 sm:py-4 text-left text-xs font-bold text-white uppercase whitespace-nowrap">
                    Résultat
                  </th>
                  <th className="px-2 sm:px-4 py-3 sm:py-4 text-left text-xs font-bold text-white uppercase whitespace-nowrap">
                    Statut
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {importHistory.map((item, idx) => (
                  <tr key={item.id} className={idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                    <td className="px-2 sm:px-4 py-3 sm:py-4 text-xs sm:text-sm font-semibold text-gray-900 whitespace-nowrap">
                      {new Date(item.created_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td className="px-2 sm:px-4 py-3 sm:py-4 text-xs sm:text-sm font-semibold text-gray-900 capitalize whitespace-nowrap">
                      {item.source_system}
                    </td>
                    <td className="px-2 sm:px-4 py-3 sm:py-4 text-xs sm:text-sm font-semibold text-gray-900 whitespace-nowrap hidden sm:table-cell">
                      {importTemplates[item.data_type]?.name || item.data_type}
                    </td>
                    <td className="px-2 sm:px-4 py-3 sm:py-4 text-xs sm:text-sm font-semibold text-gray-900 max-w-xs truncate hidden lg:table-cell">
                      {item.file_name}
                    </td>
                    <td className="px-2 sm:px-4 py-3 sm:py-4 text-xs sm:text-sm font-semibold text-gray-900 whitespace-nowrap">
                      <div className="flex items-center space-x-1 sm:space-x-2">
                        <span className="text-green-600 font-bold">{item.successful_rows}</span>
                        <span className="text-gray-400">/</span>
                        <span className="text-gray-600 font-bold">{item.total_rows}</span>
                        {item.failed_rows > 0 && (
                          <span className="text-red-600 font-bold hidden sm:inline">({item.failed_rows})</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 sm:px-4 py-3 sm:py-4 text-xs sm:text-sm whitespace-nowrap">
                      <span className={`px-2 sm:px-3 py-1 sm:py-2 rounded-lg sm:rounded-xl text-xs font-bold shadow-md ${
                        item.status === 'completed' ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white' :
                        item.status === 'partial' ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white' :
                        item.status === 'failed' ? 'bg-gradient-to-r from-red-500 to-rose-500 text-white' :
                        item.status === 'processing' ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white' :
                        'bg-gray-200 text-gray-800'
                      }`}>
                        {item.status === 'completed' ? 'OK' :
                         item.status === 'partial' ? 'Part.' :
                         item.status === 'failed' ? 'Err.' :
                         item.status === 'processing' ? 'En cours' :
                         'Att.'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
