import { useState, useEffect } from 'react';
import { Building2, CheckCircle, Coins, DollarSign, Download, Edit2, FileText, MoreVertical, Plus, RefreshCw, Send, Trash2, User } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

export default function PayrollManager() {
  const { currency } = useCompanyCurrency();
  const [employees, setEmployees] = useState<any[]>([]);
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPayroll, setEditingPayroll] = useState<any>(null);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusPayroll, setStatusPayroll] = useState<any>(null);
  const { user } = useAuth();

  // Fonction pour formater les postes (enlever les underscores)
  const formatPosition = (position: string) => {
    if (!position) return '';
    return position.replace(/_/g, ' ');
  };

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [formData, setFormData] = useState({
    employee_id: '',
    period_month: currentMonth,
    period_year: currentYear,

    // Company info
    company_name: '',
    company_address: '',
    company_rccm: '',
    company_cnss: '',
    company_logo_url: '',

    // Employee info
    employee_number: '',
    employee_name: '',
    position: '',
    employment_type: 'CDI',
    base_hours: 173.33,

    // Remuneration
    gross_salary: 0,
    bonuses: 0,
    overtime_pay: 0,

    // Deductions
    cnss_employee: 0,
    irpp: 0,
    irpp_rate: 10,
    other_deductions: 0,
    other_deductions_label: '',

    // Net salary (calculated)
    net_salary: 0,

    // Employer charges (calculated)
    cnss_employer: 0,
    total_employer_cost: 0,

    payment_method: 'bank_transfer',
    observations: ''
  });

  const months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  useEffect(() => {
    fetchData();
  }, [user]);

  useEffect(() => {
    calculatePayroll();
  }, [
    formData.gross_salary,
    formData.bonuses,
    formData.overtime_pay,
    formData.irpp_rate,
    formData.other_deductions
  ]);

  // S'assurer que les champs de l'entreprise sont toujours à jour
  useEffect(() => {
    if (companyInfo && !editingPayroll && showForm) {
      setFormData(prev => ({
        ...prev,
        company_name: companyInfo.name || '',
        company_address: companyInfo.address || '',
        company_rccm: companyInfo.registration_number || companyInfo.rccm || '',
        company_cnss: companyInfo.company_cnss_number || '',
        company_logo_url: companyInfo.logo_url || ''
      }));
      setLogoPreview(companyInfo.logo_url || '');
    }
  }, [companyInfo, showForm, editingPayroll]);

  const calculatePayroll = () => {
    const totalGross = Number(formData.gross_salary) + Number(formData.bonuses) + Number(formData.overtime_pay);
    const cnssEmployee = totalGross * 0.05; // 5%
    const irpp = totalGross * (Number(formData.irpp_rate) / 100);
    const netSalary = totalGross - cnssEmployee - irpp - Number(formData.other_deductions);
    const cnssEmployer = totalGross * 0.18; // 18%
    const totalEmployerCost = totalGross + cnssEmployer;

    setFormData(prev => ({
      ...prev,
      cnss_employee: cnssEmployee,
      irpp: irpp,
      net_salary: netSalary,
      cnss_employer: cnssEmployer,
      total_employer_cost: totalEmployerCost
    }));
  };

  const fetchData = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        // Fetch company info including manager_title
        const { data: companyData } = await supabase
          .from('companies')
          .select('*')
          .eq('id', profileData.company_id)
          .maybeSingle();

        if (companyData) {
          setCompanyInfo(companyData);
          setFormData(prev => ({
            ...prev,
            company_name: companyData.name || '',
            company_address: companyData.address || '',
            company_rccm: companyData.registration_number || companyData.rccm || '',
            company_cnss: companyData.company_cnss_number || '',
            company_logo_url: companyData.logo_url || ''
          }));
          setLogoPreview(companyData.logo_url || '');
        }

        // Fetch employees
        const { data: employeesData } = await supabase
          .from('employees')
          .select('*')
          .eq('company_id', profileData.company_id)
          .eq('status', 'active')
          .order('first_name', { ascending: true });

        // Fetch payrolls
        const { data: payrollsData } = await supabase
          .from('payroll_slips')
          .select('*')
          .eq('company_id', profileData.company_id)
          .order('created_at', { ascending: false });

        setEmployees(employeesData || []);
        setPayrolls(payrollsData || []);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleEmployeeChange = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    if (employee) {
      setFormData(prev => ({
        ...prev,
        employee_id: employeeId,
        employee_number: employee.employee_number || '',
        employee_name: `${employee.first_name} ${employee.last_name}`,
        position: formatPosition(employee.position || ''),
        employment_type: employee.employment_type || 'CDI',
        gross_salary: employee.salary || 0
      }));
    }
  };

  const generateSlipNumber = () => {
    return `PAIE-${Date.now().toString().slice(-8)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      if (editingPayroll) {
        const { error } = await supabase
          .from('payroll_slips')
          .update(formData)
          .eq('id', editingPayroll.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('payroll_slips')
          .insert([{
            ...formData,
            company_id: profileData.company_id,
            slip_number: generateSlipNumber(),
            status: 'draft'
          }]);

        if (error) throw error;
      }

      await fetchData();
      setShowForm(false);
      setEditingPayroll(null);
      resetForm();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const resetForm = () => {
    setFormData(prev => ({
      ...prev,
      employee_id: '',
      period_month: currentMonth,
      period_year: currentYear,
      // Garder les infos de l'entreprise déjà chargées
      company_name: companyInfo?.name || prev.company_name,
      company_address: companyInfo?.address || prev.company_address,
      company_rccm: companyInfo?.rccm || prev.company_rccm,
      company_cnss: companyInfo?.company_cnss_number || prev.company_cnss,
      company_logo_url: companyInfo?.logo_url || prev.company_logo_url,
      employee_number: '',
      employee_name: '',
      position: '',
      employment_type: 'CDI',
      base_hours: 173.33,
      gross_salary: 0,
      bonuses: 0,
      overtime_pay: 0,
      cnss_employee: 0,
      irpp: 0,
      irpp_rate: 10,
      other_deductions: 0,
      other_deductions_label: '',
      net_salary: 0,
      cnss_employer: 0,
      total_employer_cost: 0,
      payment_method: 'bank_transfer',
      observations: ''
    }));
    setLogoPreview(companyInfo?.logo_url || logoPreview);
    setEditingPayroll(null);
  };

  const validatePayroll = async (payrollId: string) => {
    try {
      const { error } = await supabase
        .from('payroll_slips')
        .update({ status: 'validated' })
        .eq('id', payrollId);

      if (error) throw error;

      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleEdit = (payroll: any) => {
    setEditingPayroll(payroll);
    setFormData({
      employee_id: payroll.employee_id,
      period_month: payroll.period_month,
      period_year: payroll.period_year,
      company_name: payroll.company_name,
      company_address: payroll.company_address,
      company_rccm: payroll.company_rccm,
      company_cnss: payroll.company_cnss,
      company_logo_url: payroll.company_logo_url,
      employee_number: payroll.employee_number,
      employee_name: payroll.employee_name,
      position: formatPosition(payroll.position),
      employment_type: payroll.employment_type,
      base_hours: payroll.base_hours,
      gross_salary: payroll.gross_salary,
      bonuses: payroll.bonuses,
      overtime_pay: payroll.overtime_pay,
      cnss_employee: payroll.cnss_employee,
      irpp: payroll.irpp,
      irpp_rate: payroll.irpp_rate,
      other_deductions: payroll.other_deductions,
      other_deductions_label: payroll.other_deductions_label,
      net_salary: payroll.net_salary,
      cnss_employer: payroll.cnss_employer,
      total_employer_cost: payroll.total_employer_cost,
      payment_method: payroll.payment_method,
      observations: payroll.observations
    });
    setLogoPreview(payroll.company_logo_url || '');
    setShowForm(true);
    setOpenMenuId(null);
  };

  const handleDelete = async (payrollId: string) => {
    if (!confirm('Voulez-vous vraiment supprimer ce bulletin de paie ?')) return;

    try {
      const { error } = await supabase
        .from('payroll_slips')
        .delete()
        .eq('id', payrollId);

      if (error) throw error;

      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleSendToEmployee = async (payrollId: string) => {
    alert('Fonctionnalité d\'envoi par email à venir');
    setOpenMenuId(null);
  };

  const handleChangeStatus = (payroll: any) => {
    setStatusPayroll(payroll);
    setShowStatusModal(true);
    setOpenMenuId(null);
  };

  const updateStatus = async (newStatus: string) => {
    if (!statusPayroll) return;

    try {
      const { error } = await supabase
        .from('payroll_slips')
        .update({ status: newStatus })
        .eq('id', statusPayroll.id);

      if (error) throw error;

      fetchData();
      setShowStatusModal(false);
      setStatusPayroll(null);
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const generatePDF = async (payrollId: string) => {
    setGeneratingPdf(true);
    try {
      const payroll = payrolls.find(p => p.id === payrollId);
      if (!payroll) return;

      const jsPDF = (await import('jspdf')).default;
      const doc = new jsPDF();

      const months = ['Janvier', 'Fevrier', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Aout', 'Septembre', 'Octobre', 'Novembre', 'Decembre'];

      // Blue header band
      doc.setFillColor(35, 98, 176);
      doc.rect(0, 0, 210, 25, 'F');

      // Title in white
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.text('Bulletin de paie - Lengo 360', 20, 12);

      // Subtitle
      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text('Modele integre - Reseau d\'entreprises (CNSS / IRPP a parametrer selon la periode)', 20, 18);

      // Logo placeholder
      doc.setDrawColor(255, 255, 255);
      doc.setFillColor(255, 255, 255);
      doc.rect(175, 5, 30, 15, 'FD');
      doc.setTextColor(200, 200, 200);
      doc.setFontSize(7);
      doc.text('LOGO', 185, 13, { align: 'center' });

      doc.setTextColor(0, 0, 0);

      // Two cards side by side
      let yPos = 35;

      // Card 1: Company info (left)
      doc.setDrawColor(35, 98, 176);
      doc.setLineWidth(0.3);
      doc.setFillColor(250, 251, 255);
      doc.roundedRect(20, yPos, 80, 40, 2, 2, 'FD');

      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(35, 98, 176);
      doc.text('Informations entreprise', 25, yPos + 6);

      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(60, 60, 60);
      let companyY = yPos + 12;
      doc.text('Raison sociale: ' + payroll.company_name, 25, companyY);
      companyY += 4;
      if (payroll.company_address) {
        doc.text('Adresse: ' + payroll.company_address, 25, companyY);
        companyY += 4;
      }
      if (payroll.company_rccm) {
        doc.text('RCCM: ' + payroll.company_rccm, 25, companyY);
        companyY += 4;
      }
      if (payroll.company_cnss) {
        doc.text('N CNSS: ' + payroll.company_cnss, 25, companyY);
        companyY += 4;
      }
      doc.text('Periode: ' + months[payroll.period_month - 1] + ' ' + payroll.period_year, 25, companyY);

      // Card 2: Employee info (right)
      doc.setDrawColor(35, 98, 176);
      doc.setFillColor(250, 251, 255);
      doc.roundedRect(110, yPos, 80, 40, 2, 2, 'FD');

      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(35, 98, 176);
      doc.text('Informations salarie', 115, yPos + 6);

      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(60, 60, 60);
      let employeeY = yPos + 12;
      doc.text('Matricule: ' + payroll.employee_number, 115, employeeY);
      employeeY += 4;
      doc.text('Nom & Prenom: ' + payroll.employee_name, 115, employeeY);
      employeeY += 4;
      doc.text('Poste: ' + formatPosition(payroll.position), 115, employeeY);
      employeeY += 4;
      doc.text('Contrat: ' + payroll.employment_type, 115, employeeY);
      employeeY += 4;
      doc.text('Base de travail: ' + payroll.base_hours + 'h', 115, employeeY);

      yPos += 48;

      // Blue separator
      doc.setDrawColor(35, 98, 176);
      doc.setLineWidth(0.5);
      doc.line(20, yPos, 190, yPos);
      yPos += 8;

      // Section 3: Remuneration table
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Remuneration et retenues', 20, yPos);
      yPos += 8;

      // Table header (blue)
      doc.setFillColor(35, 98, 176);
      doc.rect(20, yPos - 5, 170, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      doc.text('Rubrique', 25, yPos);
      doc.text('Montant ({currency})', 140, yPos);
      yPos += 8;

      // Table content
      doc.setTextColor(102, 102, 102);
      doc.setFont(undefined, 'normal');
      doc.setDrawColor(220, 220, 220);

      const formatAmount = (amount: number) => {
        return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      };

      const tableData = [
        ['Salaire brut mensuel', formatAmount(payroll.gross_salary)],
        ['Primes / Heures sup. / Avantages', formatAmount(payroll.bonuses + payroll.overtime_pay)],
        ['CNSS (part salarie)', formatAmount(payroll.cnss_employee)],
        ['IRPP (retenu a la source)', formatAmount(payroll.irpp)],
      ];

      if (payroll.other_deductions > 0) {
        tableData.push([payroll.other_deductions_label || 'Autres retenues', formatAmount(payroll.other_deductions)]);
      }

      tableData.forEach(([label, value]) => {
        doc.rect(20, yPos - 5, 170, 7, 'S');
        doc.text(label, 25, yPos);
        doc.text(value, 140, yPos);
        yPos += 7;
      });

      // Net salary
      doc.setFillColor(240, 240, 240);
      doc.rect(20, yPos - 5, 170, 8, 'F');
      doc.setTextColor(0, 0, 0);
      doc.setFont(undefined, 'bold');
      doc.text('Net a payer', 25, yPos);
      doc.text(formatAmount(payroll.net_salary), 140, yPos);
      yPos += 13;

      // Blue separator
      doc.setDrawColor(35, 98, 176);
      doc.line(20, yPos, 190, yPos);
      yPos += 8;

      // Section 4: Employer charges
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Charges employeur (hors salaire)', 20, yPos);
      yPos += 8;

      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(102, 102, 102);
      doc.text('CNSS (part patronale):', 25, yPos);
      doc.text(formatAmount(payroll.cnss_employer) + ' {currency}', 140, yPos);
      yPos += 6;
      doc.text('Cout total employeur:', 25, yPos);
      doc.setFont(undefined, 'bold');
      doc.text(formatAmount(payroll.total_employer_cost) + ' {currency}', 140, yPos);
      yPos += 12;

      // Blue separator
      doc.setDrawColor(35, 98, 176);
      doc.line(20, yPos, 190, yPos);
      yPos += 8;

      // Section 5: Payment & observations
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.text('Mentions & paiements', 20, yPos);
      yPos += 8;

      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(102, 102, 102);

      const paymentMethods: any = {
        'bank_transfer': 'Virement bancaire',
        'check': 'Cheque',
        'cash': 'Especes',
        'mobile_money': 'Lengo Pay'
      };
      doc.text('Mode de paiement: ' + (paymentMethods[payroll.payment_method] || payroll.payment_method), 20, yPos);
      yPos += 8;

      if (payroll.observations) {
        doc.text('Observations:', 20, yPos);
        yPos += 5;
        const lines = doc.splitTextToSize(payroll.observations, 170);
        doc.text(lines, 20, yPos);
        yPos += lines.length * 5 + 8;
      }

      // Signature section with dynamic manager title
      yPos = 250;
      doc.setFontSize(9);
      doc.setTextColor(80, 80, 80);

      // Fetch company data to get manager title
      const { data: companyData } = await supabase
        .from('companies')
        .select('manager_title')
        .eq('id', payroll.company_id)
        .maybeSingle();

      const managerTitle = companyData?.manager_title || 'Directeur General';
      doc.text('Cachet / Mention Le ' + managerTitle, 160, yPos);

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text('Note : Ajuster baremes IRPP et plafonds CNSS selon la periode', 20, 280);
      doc.text('et la reglementation DGI/CNSS en vigueur.', 20, 285);
      doc.text('Genere depuis Lengo 360', 190, 285, { align: 'right' });

      // Save PDF
      doc.save('bulletin-paie-' + payroll.employee_name + '-' + months[payroll.period_month - 1] + '-' + payroll.period_year + '.pdf');
      setOpenMenuId(null);
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion de la paie</h2>
          <p className="text-gray-600 mt-1">Créez et gérez les bulletins de paie</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouveau bulletin de paie
        </button>
      </div>

      <div className="grid gap-4">
        {payrolls.map((payroll) => (
          <div key={payroll.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <DollarSign size={24} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{payroll.employee_name}</h3>
                  <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                    <span>{months[payroll.period_month - 1]} {payroll.period_year}</span>
                    <span>{formatPosition(payroll.position)}</span>
                    <span className="font-medium text-blue-600">
                      Net: {payroll.net_salary.toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  payroll.status === 'paid' ? 'bg-green-100 text-green-800' :
                  payroll.status === 'validated' ? 'bg-blue-100 text-blue-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {payroll.status === 'paid' ? 'Payé' :
                   payroll.status === 'validated' ? 'Validé' : 'Brouillon'}
                </span>
                {payroll.status === 'draft' && (
                  <button
                    onClick={() => validatePayroll(payroll.id)}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                    title="Valider"
                  >
                    <CheckCircle size={20} />
                  </button>
                )}
                <button
                  onClick={() => generatePDF(payroll.id)}
                  className={`p-2 rounded-lg ${
                    payroll.status === 'validated' || payroll.status === 'paid'
                      ? 'text-blue-600 hover:bg-blue-50'
                      : 'text-gray-400 cursor-not-allowed'
                  }`}
                  disabled={payroll.status === 'draft' || generatingPdf}
                  title="Télécharger PDF"
                >
                  <Download size={20} />
                </button>
                <div className="relative">
                  <button
                    onClick={() => setOpenMenuId(openMenuId === payroll.id ? null : payroll.id)}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                    title="Actions"
                  >
                    <MoreVertical size={20} />
                  </button>
                  {openMenuId === payroll.id && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                      <button
                        onClick={() => handleEdit(payroll)}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <Edit2 size={16} />
                        Modifier
                      </button>
                      <button
                        onClick={() => handleChangeStatus(payroll)}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <RefreshCw size={16} />
                        Changer le statut
                      </button>
                      <button
                        onClick={() => handleSendToEmployee(payroll.id)}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <Send size={16} />
                        Envoyer au salarié
                      </button>
                      <button
                        onClick={() => handleDelete(payroll.id)}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <Trash2 size={16} />
                        Supprimer
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {payrolls.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-xl">
            <DollarSign size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600">Aucun bulletin de paie</p>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 sticky top-0 z-10" style={{ backgroundColor: '#2362B0' }}>
              <h2 className="text-2xl font-bold text-white">
                {editingPayroll ? 'Modifier le bulletin de paie' : 'Nouveau bulletin de paie'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-2 gap-6">
                {/* 1️⃣ Informations de l'entreprise */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Building2 size={20} className="text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Informations de l'entreprise</h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Logo</label>
                      <div className="flex items-center gap-4">
                        {logoPreview && (
                          <img src={logoPreview} alt="Logo" className="w-20 h-20 object-contain border rounded-lg" />
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Raison sociale *</label>
                      <input
                        type="text"
                        required
                        value={formData.company_name}
                        onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Adresse</label>
                      <input
                        type="text"
                        value={formData.company_address}
                        onChange={(e) => setFormData({ ...formData, company_address: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">RCCM</label>
                        <input
                          type="text"
                          value={formData.company_rccm}
                          readOnly
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                          title="Ce champ est automatiquement rempli depuis vos paramètres généraux"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">N° CNSS</label>
                        <input
                          type="text"
                          value={formData.company_cnss}
                          onChange={(e) => setFormData({ ...formData, company_cnss: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Période *</label>
                        <select
                          required
                          value={formData.period_month}
                          onChange={(e) => setFormData({ ...formData, period_month: Number(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          {months.map((month, index) => (
                            <option key={index} value={index + 1}>{month}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Année *</label>
                        <input
                          type="number"
                          required
                          value={formData.period_year}
                          onChange={(e) => setFormData({ ...formData, period_year: Number(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2️⃣ Informations du salarié */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <User size={20} className="text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Informations du salarié</h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Salarié *</label>
                      <select
                        required
                        value={formData.employee_id}
                        onChange={(e) => handleEmployeeChange(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Sélectionner un salarié</option>
                        {employees.map(emp => (
                          <option key={emp.id} value={emp.id}>
                            {emp.first_name} {emp.last_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Matricule</label>
                      <input
                        type="text"
                        readOnly
                        value={formData.employee_number}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Nom & Prénom</label>
                      <input
                        type="text"
                        readOnly
                        value={formData.employee_name}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Poste</label>
                      <input
                        type="text"
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Type de contrat *</label>
                        <select
                          required
                          value={formData.employment_type}
                          onChange={(e) => setFormData({ ...formData, employment_type: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="CDI">CDI</option>
                          <option value="CDD">CDD</option>
                          <option value="Stage">Stage</option>
                          <option value="Freelance">Freelance</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Base horaire</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.base_hours}
                          onChange={(e) => setFormData({ ...formData, base_hours: Number(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3️⃣ Rémunération & retenues */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Coins size={20} className="text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Rémunération & retenues</h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Salaire brut *</label>
                      <input
                        type="number"
                        required
                        value={formData.gross_salary}
                        onChange={(e) => setFormData({ ...formData, gross_salary: Number(e.target.value) })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Primes</label>
                        <input
                          type="number"
                          value={formData.bonuses}
                          onChange={(e) => setFormData({ ...formData, bonuses: Number(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Heures sup.</label>
                        <input
                          type="number"
                          value={formData.overtime_pay}
                          onChange={(e) => setFormData({ ...formData, overtime_pay: Number(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="border-t border-gray-300 pt-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">CNSS salarié (5%)</label>
                          <input
                            type="number"
                            readOnly
                            value={formData.cnss_employee.toFixed(2)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">IRPP (%)</label>
                          <input
                            type="number"
                            value={formData.irpp_rate}
                            onChange={(e) => setFormData({ ...formData, irpp_rate: Number(e.target.value) })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">IRPP (montant)</label>
                        <input
                          type="number"
                          readOnly
                          value={formData.irpp.toFixed(2)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                        />
                      </div>

                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Autres retenues</label>
                        <input
                          type="text"
                          placeholder="Libellé"
                          value={formData.other_deductions_label}
                          onChange={(e) => setFormData({ ...formData, other_deductions_label: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 mb-2"
                        />
                        <input
                          type="number"
                          placeholder="Montant"
                          value={formData.other_deductions}
                          onChange={(e) => setFormData({ ...formData, other_deductions: Number(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="border-t border-gray-300 pt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Net à payer</label>
                      <input
                        type="number"
                        readOnly
                        value={formData.net_salary.toFixed(2)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-blue-50 text-blue-900 font-bold text-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* 4️⃣ Charges employeur & PDF */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <FileText size={20} className="text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Charges employeur & finalisation</h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">CNSS employeur (18%)</label>
                      <input
                        type="number"
                        readOnly
                        value={formData.cnss_employer.toFixed(2)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Coût total employeur</label>
                      <input
                        type="number"
                        readOnly
                        value={formData.total_employer_cost.toFixed(2)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-green-50 text-green-900 font-bold text-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Mode de paiement *</label>
                      <select
                        required
                        value={formData.payment_method}
                        onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="bank_transfer">Virement bancaire</option>
                        <option value="check">Chèque</option>
                        <option value="cash">Espèces</option>
                        <option value="mobile_money">Lengo Pay</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Observations</label>
                      <textarea
                        value={formData.observations}
                        onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                        rows={4}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Notes ou remarques..."
                      />
                    </div>

                    <div className="border-t border-gray-300 pt-4 space-y-2">
                      <p className="text-sm text-gray-600 italic">
                        Après avoir créé le bulletin, vous pourrez :
                      </p>
                      <ul className="text-sm text-gray-600 space-y-1 ml-4">
                        <li>• Générer le PDF officiel</li>
                        <li>• Télécharger le bulletin</li>
                        <li>• L'envoyer au salarié</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingPayroll ? 'Mettre à jour' : 'Créer le bulletin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStatusModal && statusPayroll && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-6 border-b border-gray-200" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-xl font-bold text-white mb-0">Changer le statut</h3>
            </div>
            <div className="p-6">
            <p className="text-sm text-gray-600 mb-4">
              Bulletin de paie de <strong>{statusPayroll.employee_name}</strong>
            </p>
            <p className="text-sm text-gray-600 mb-6">
              Statut actuel: <strong className={`${
                statusPayroll.status === 'paid' ? 'text-green-600' :
                statusPayroll.status === 'validated' ? 'text-blue-600' :
                'text-gray-600'
              }`}>
                {statusPayroll.status === 'paid' ? 'Payé' :
                 statusPayroll.status === 'validated' ? 'Validé' : 'Brouillon'}
              </strong>
            </p>

            <div className="space-y-3">
              <button
                onClick={() => updateStatus('draft')}
                disabled={statusPayroll.status === 'draft'}
                className={`w-full px-4 py-3 rounded-lg text-left flex items-center justify-between ${
                  statusPayroll.status === 'draft'
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span>Brouillon</span>
                {statusPayroll.status === 'draft' && <span className="text-sm">(Actuel)</span>}
              </button>

              <button
                onClick={() => updateStatus('validated')}
                disabled={statusPayroll.status === 'validated'}
                className={`w-full px-4 py-3 rounded-lg text-left flex items-center justify-between ${
                  statusPayroll.status === 'validated'
                    ? 'bg-blue-100 text-blue-400 cursor-not-allowed'
                    : 'bg-blue-50 hover:bg-blue-100 text-blue-700'
                }`}
              >
                <span>Validé</span>
                {statusPayroll.status === 'validated' && <span className="text-sm">(Actuel)</span>}
              </button>

              <button
                onClick={() => updateStatus('paid')}
                disabled={statusPayroll.status === 'paid'}
                className={`w-full px-4 py-3 rounded-lg text-left flex items-center justify-between ${
                  statusPayroll.status === 'paid'
                    ? 'bg-green-100 text-green-400 cursor-not-allowed'
                    : 'bg-green-50 hover:bg-green-100 text-green-700'
                }`}
              >
                <span>Payé</span>
                {statusPayroll.status === 'paid' && <span className="text-sm">(Actuel)</span>}
              </button>
            </div>

            <button
              onClick={() => {
                setShowStatusModal(false);
                setStatusPayroll(null);
              }}
              className="w-full mt-6 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Annuler
            </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
