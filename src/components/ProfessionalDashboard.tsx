import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { doc, updateDoc, collection, query, where, getDocs, orderBy, arrayUnion, limit, addDoc, serverTimestamp } from 'firebase/firestore';
import { Eye, MessageSquare, Clock, ShieldCheck, AlertCircle, Send, LayoutDashboard, UserCircle, BarChart3, ClipboardList, Star, ChevronRight, Menu, X, Bell, Settings, LogOut, MapPin, CheckCircle, MessageCircle, Briefcase, CreditCard, Tag, Crown, AlertTriangle, Heart, FileDown, FileText, Download, Users, Award } from 'lucide-react';
import { VipButton } from './VipButton';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { generateProfessionalMonthlyReportPdf } from '../utils/professionalReportPdf';
import { ProfessionalOnboarding } from './ProfessionalOnboarding';
import { Profile } from './Profile';
import { CuadrillaManager } from './CuadrillaManager';
import { GarantiaVecinalBadge } from './GarantiaVecinalBadge';
import { OnboardingChecklistCard } from './OnboardingChecklistCard';
import { WhatsAppStatusCardGenerator } from './WhatsAppStatusCardGenerator';
import { getPresupuestosCount, getLocalPresupuestosCount } from '../utils/presupuestosStorage';
import { UserFavoritesSection } from './UserFavoritesSection';
import { Skeleton } from './ui/Skeleton';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { QRCodeCanvas } from 'qrcode.react';
import { NotificationsDropdown } from './NotificationsDropdown';
import { getVipStatus, getVipDiffInfo, checkAndExpireUserVip, isVipActive } from '../utils/vipUtils';
import { TrabajosSolicitados } from './TrabajosSolicitados';
import { ProfessionalMyQuotes } from './ProfessionalMyQuotes';
import { ProfessionalRequestsChart } from './ProfessionalRequestsChart';
import { ProfessionalWeeklyPerformanceChart } from './ProfessionalWeeklyPerformanceChart';
import { fcmService, FcmStatus } from '../services/fcmService';
import { CachedImage } from './CachedImage';
import { safeLocalStorage } from '../utils/storage';
import { triggerNotificationPermissionPrompt } from './NotificationPermissionModal';

type TabType = 'resumen' | 'mis-presupuestos' | 'trabajos' | 'pedidos' | 'cuadrilla' | 'perfil' | 'estadisticas' | 'reseñas' | 'favoritos';

export const ProfessionalDashboard: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('resumen');
  const [activeProfileSection, setActiveProfileSection] = useState<string>('datos');
  const [isProfileExpanded, setIsProfileExpanded] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [statsData, setStatsData] = useState<any[]>([]);
  const [fcmStatus, setFcmStatus] = useState<FcmStatus | null>(null);
  const [activatingFcm, setActivatingFcm] = useState(false);
  const [showStatusCardModal, setShowStatusCardModal] = useState<boolean>(
    searchParams.get('welcome') === '1'
  );
  const [presupuestosCount, setPresupuestosCount] = useState<number>(() => getLocalPresupuestosCount().userCount);

  useEffect(() => {
    if (searchParams.get('welcome') === '1') {
      setShowStatusCardModal(true);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('welcome');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    fcmService.getStatus().then(setFcmStatus);
    if (currentUser?.uid) {
      getPresupuestosCount(currentUser.uid).then(({ userCount }) => {
        const fromProfile = Math.max(
          currentUser.presupuestosRealizados || 0,
          currentUser.profesionalInfo?.presupuestosRealizados || 0
        );
        setPresupuestosCount(Math.max(userCount, fromProfile));
      });
    }
    const onCountUpdate = (ev: any) => {
      if (ev?.detail?.userCount !== undefined) {
        setPresupuestosCount(prev => Math.max(prev, ev.detail.userCount));
      }
    };
    window.addEventListener('presupuestos_count_updated', onCountUpdate);
    return () => window.removeEventListener('presupuestos_count_updated', onCountUpdate);
  }, [currentUser]);

  const handleToggleFcm = async () => {
    if (!currentUser) return;
    if (!fcmStatus?.isEnabled) {
      triggerNotificationPermissionPrompt();
      return;
    }

    setActivatingFcm(true);
    try {
      await fcmService.triggerTestNotification();
    } finally {
      setActivatingFcm(false);
    }
  };

  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfSuccess, setPdfSuccess] = useState(false);

  const handleDownloadMonthlyPdf = async (customMonth?: string) => {
    if (!currentUser) return;
    setGeneratingPdf(true);
    try {
      await generateProfessionalMonthlyReportPdf({
        professional: currentUser,
        statsData,
        reviewsCount: currentUser.profesionalInfo?.reviewCount || 0,
        ratingAvg: currentUser.profesionalInfo?.ratingAvg || 5.0,
        monthName: customMonth,
        year: new Date().getFullYear()
      });
      setPdfSuccess(true);
      setTimeout(() => setPdfSuccess(false), 4000);
    } catch (err) {
      console.error("Error al generar reporte mensual PDF:", err);
    } finally {
      setGeneratingPdf(false);
    }
  };

  useEffect(() => {
    const fetchStats = async () => {
      if (!currentUser) return;
      try {
        const q = query(
          collection(db, 'usuarios', currentUser.uid, 'stats'),
          orderBy('date', 'desc'),
          limit(7)
        );
        const snapshot = await getDocs(q);
        const data = snapshot.docs.map(doc => {
          const d = doc.data();
          return {
            name: new Date(d.date).toLocaleDateString('es-AR', { weekday: 'short' }),
            vistas: d.views || 0,
            clics: d.clicks || 0,
            fullDate: d.date
          };
        }).reverse();
        
        // If no data, provide some empty states for the chart
        if (data.length === 0) {
          setStatsData([
            { name: 'Lun', vistas: 0, clics: 0 },
            { name: 'Mar', vistas: 0, clics: 0 },
            { name: 'Mie', vistas: 0, clics: 0 },
            { name: 'Jue', vistas: 0, clics: 0 },
            { name: 'Vie', vistas: 0, clics: 0 },
            { name: 'Sab', vistas: 0, clics: 0 },
            { name: 'Dom', vistas: 0, clics: 0 },
          ]);
        } else {
          setStatsData(data);
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      }
    };
    fetchStats();
  }, [currentUser]);

  // Sistema de verificación en tiempo real y alertas de vencimiento VIP (7 días antes)
  useEffect(() => {
    const checkVipStatusAndNotify = async () => {
      if (!currentUser || currentUser.rol !== 'profesional') return;
      const info = currentUser.profesionalInfo;
      if (!info) return;

      // Si el VIP ya caducó en la fecha, marcarlo como expirado en Firestore
      if (info.isVip && !isVipActive(info)) {
        await checkAndExpireUserVip(currentUser.uid, info);
        return;
      }

      const status = getVipStatus(info);
      const diff = getVipDiffInfo(info);

      // Si vence en 7 días o menos y no es fecha pasada
      if (status === 'expiring_soon' && !diff.isPast && diff.days <= 7) {
        const notifKey = `vip_exp_warn_${currentUser.uid}_${diff.days}d`;
        if (!safeLocalStorage.getItem(notifKey)) {
          try {
            await addDoc(collection(db, 'notificaciones'), {
              userId: currentUser.uid,
              tipo: 'vip_expirando',
              titulo: `⚠️ Tu Membresía VIP vence en ${diff.days} ${diff.days === 1 ? 'día' : 'días'}`,
              mensaje: `Tu suscripción VIP caduca el ${diff.expirationDate?.toLocaleDateString('es-AR')}. Renová hoy mismo para no perder tu posición destacada en los resultados de Bahía Blanca y mantener tu insignia dorada activa.`,
              leida: false,
              fecha: serverTimestamp(),
              referenciaId: 'vip_renovacion'
            });
            safeLocalStorage.setItem(notifKey, new Date().toISOString());
          } catch (err) {
            console.error("Error al registrar notificación de VIP próximo a vencer:", err);
          }
        }
      }
    };

    checkVipStatusAndNotify();
  }, [currentUser]);

  if (!currentUser || currentUser.rol !== 'profesional') {
    return <div className="p-8 text-center text-gray-500">Acceso denegado.</div>;
  }

  const { profesionalInfo } = currentUser;
  const isAvailable = profesionalInfo?.disponibilidadInmediata || false;

  const vipStatus = getVipStatus(profesionalInfo);
  const vipDiff = getVipDiffInfo(profesionalInfo);

  const toggleAvailability = async () => {
    setUpdating(true);
    try {
      const userRef = doc(db, 'usuarios', currentUser.uid);
      await updateDoc(userRef, {
        'profesionalInfo.disponibilidadInmediata': !isAvailable
      });
    } catch (error) {
      console.error("Error updating availability:", error);
    } finally {
      setUpdating(false);
    }
  };

  const menuItems = [
    { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
    { id: 'mis-presupuestos', label: 'Mis Presupuestos', icon: Tag },
    { id: 'trabajos', label: 'Tablón de Trabajos', icon: Briefcase },
    { id: 'pedidos', label: 'Presupuestos Directos', icon: ClipboardList },
    { id: 'cuadrilla', label: 'Mi Cuadrilla', icon: Users },
    { 
      id: 'perfil', 
      label: 'Mi Perfil', 
      icon: UserCircle,
      subItems: [
        { id: 'datos', label: 'Datos Básicos', icon: UserCircle },
        { id: 'profesional', label: 'Info Profesional y Garantía', icon: Briefcase },
        { id: 'cuadrilla', label: 'Mi Cuadrilla', icon: Users },
        { id: 'portafolio', label: 'Portafolio', icon: Eye },
        { id: 'precios', label: 'Precios', icon: CreditCard },
        { id: 'verificacion', label: 'Verificación', icon: ShieldCheck },
      ]
    },
    { id: 'estadisticas', label: 'Estadísticas', icon: BarChart3 },
    { id: 'reseñas', label: 'Reseñas', icon: Star },
    { id: 'favoritos', label: 'Mis Favoritos', icon: Heart },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 -mt-8 -mx-4 sm:-mx-8">
      {/* Mobile Header */}
      <div className="lg:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-gray-600 dark:text-gray-400">
            <Menu size={24} />
          </button>
          <span className="font-bold text-gray-900 dark:text-white">Panel Profesional</span>
        </div>
        <div className="flex items-center gap-2">
          <NotificationsDropdown />
          <CachedImage 
            src={currentUser.fotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.nombre)}`} 
            alt="Perfil" 
            className="w-8 h-8 rounded-full object-cover border border-gray-200" 
            containerClassName="w-8 h-8 rounded-full shrink-0"
            loading="lazy"
          />
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`
          fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <div className="h-full flex flex-col">
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-200 dark:shadow-none">
                  B
                </div>
                <span className="font-bold text-xl text-gray-900 dark:text-white tracking-tight">BahíaServis</span>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
              {menuItems.map((item) => (
                <div key={item.id}>
                  <button
                    onClick={() => {
                      if (item.subItems) {
                        setIsProfileExpanded(!isProfileExpanded);
                        setActiveTab(item.id as TabType);
                      } else {
                        setActiveTab(item.id as TabType);
                        setIsSidebarOpen(false);
                      }
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeTab === item.id && (!item.subItems || !isProfileExpanded)
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 dark:shadow-none'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon size={20} />
                      {item.label}
                    </div>
                    {item.subItems && (
                      <ChevronRight 
                        size={16} 
                        className={`transition-transform duration-200 ${isProfileExpanded ? 'rotate-90' : ''}`} 
                      />
                    )}
                  </button>
                  
                  {item.subItems && isProfileExpanded && (
                    <div className="mt-1 ml-4 pl-4 border-l-2 border-indigo-100 dark:border-indigo-900/50 space-y-1 animate-in slide-in-from-top-2 duration-200">
                      {item.subItems.map((sub) => (
                        <button
                          key={sub.id}
                          onClick={() => {
                            setActiveTab('perfil');
                            setActiveProfileSection(sub.id);
                            setIsSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-xs font-medium transition-all ${
                            activeTab === 'perfil' && activeProfileSection === sub.id
                              ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400'
                              : 'text-gray-500 dark:text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-indigo-600'
                          }`}
                        >
                          <sub.icon size={14} />
                          {sub.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </nav>

            <div className="p-4 border-t border-gray-100 dark:border-gray-700 space-y-1">
              <Link to="/" className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">
                <Settings size={20} />
                Ir al Inicio
              </Link>
              <button 
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <LogOut size={20} />
                Cerrar Sesión
              </button>
            </div>
          </div>
        </aside>

        {/* Overlay for mobile sidebar */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-6xl mx-auto w-full">
          {/* Onboarding Tutorial */}
          {!profesionalInfo?.onboardingCompleted && (
            <div className="mb-8">
              <ProfessionalOnboarding userId={currentUser.uid} />
            </div>
          )}

          {/* Banner de Aviso de Vencimiento VIP (7 días antes o expirado) */}
          {vipStatus === 'expiring_soon' && (
            <div className="mb-8 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 p-6 rounded-2xl border border-amber-200 dark:border-amber-800/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-amber-500 text-slate-950 rounded-xl flex-shrink-0">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-amber-200/80 dark:bg-amber-900/60 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                      Aviso de Renovación VIP
                    </span>
                    <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                      Vence el {vipDiff.expirationDate?.toLocaleDateString('es-AR')}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold leading-tight">
                    ¡Tu membresía VIP vence en {vipDiff.days} {vipDiff.days === 1 ? 'día' : 'días'}!
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-200/80 mt-1 max-w-2xl font-medium leading-relaxed">
                    Al vencer, tu perfil perderá automáticamente el badge de <strong>VIP</strong> y la posición preferencial en los resultados de Bahía Blanca. Renová para mantener tu visibilidad prioritaria.
                  </p>
                </div>
              </div>
              <div className="flex-shrink-0 w-full md:w-auto">
                <VipButton />
              </div>
            </div>
          )}

          {vipStatus === 'expired' && (
            <div className="mb-8 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200 p-6 rounded-2xl border border-rose-200 dark:border-rose-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-rose-500 text-white rounded-xl flex-shrink-0">
                  <Crown size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-rose-200/80 dark:bg-rose-900/60 text-rose-900 dark:text-rose-200 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider">
                      Membresía Expirada
                    </span>
                    {vipDiff.expirationDate && (
                      <span className="text-xs text-rose-700 dark:text-rose-300">
                        Caducó el {vipDiff.expirationDate.toLocaleDateString('es-AR')}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold">Tu membresía VIP ha finalizado</h3>
                  <p className="text-xs sm:text-sm text-rose-900/80 dark:text-rose-200/80 mt-1 max-w-2xl leading-relaxed">
                    Tu perfil volvió al estado estándar. Reactivá tu suscripción VIP para volver a estar en el tope de tu rubro y recibir más contactos directos.
                  </p>
                </div>
              </div>
              <div className="flex-shrink-0 w-full md:w-auto">
                <VipButton />
              </div>
            </div>
          )}

          {activeTab === 'resumen' && (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Hola, {currentUser.nombre} 👋</h1>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">Acá tenés un resumen de tu actividad hoy.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowStatusCardModal(true)}
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-full text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <MessageCircle size={16} />
                    <span>Tarjeta para Estado de WhatsApp</span>
                  </button>
                  {profesionalInfo?.isVerified ? (
                    <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-4 py-2 rounded-full text-sm font-bold border border-blue-200">
                      <ShieldCheck size={18} />
                      Perfil Verificado
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 px-4 py-2 rounded-full text-sm font-bold border border-amber-200">
                      <AlertCircle size={18} />
                      Pendiente de Verificación
                    </span>
                  )}
                </div>
              </div>

              {/* Checklist de primeros pasos (4 misiones con barra de progreso) */}
              <OnboardingChecklistCard
                user={currentUser}
                onGoToPhoto={() => {
                  setActiveTab('perfil');
                  setActiveProfileSection('datos');
                }}
                onGoToVerification={() => {
                  setActiveTab('perfil');
                  setActiveProfileSection('verificacion');
                }}
                onGoToGarantiaOrCuadrilla={target => {
                  if (target === 'cuadrilla') {
                    setActiveTab('cuadrilla');
                  } else {
                    setActiveTab('perfil');
                    setActiveProfileSection('profesional');
                  }
                }}
                onOpenStatusCard={() => setShowStatusCardModal(true)}
              />

              {/* Generador de Tarjeta Digital para Estados de WhatsApp */}
              {showStatusCardModal && (
                <WhatsAppStatusCardGenerator
                  user={currentUser}
                  onClose={() => setShowStatusCardModal(false)}
                />
              )}

              {/* Quick Availability Toggle */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className={`p-4 rounded-2xl ${isAvailable ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                    <Clock size={32} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Disponibilidad Inmediata</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Activá esto si podés tomar trabajos ahora mismo.</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`font-bold text-lg ${isAvailable ? 'text-green-600' : 'text-gray-400'}`}>
                    {isAvailable ? 'Disponible' : 'No disponible'}
                  </span>
                  <button
                    onClick={toggleAvailability}
                    disabled={updating}
                    className={`
                      relative inline-flex h-10 w-18 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2
                      ${isAvailable ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}
                      ${updating ? 'opacity-50 cursor-not-allowed' : ''}
                    `}
                  >
                    <span
                      className={`
                        pointer-events-none inline-block h-9 w-9 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out
                        ${isAvailable ? 'translate-x-8' : 'translate-x-0'}
                      `}
                    />
                  </button>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 group hover:border-indigo-300 transition-all">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-2xl text-amber-600 dark:text-amber-400">
                      <Star size={24} />
                    </div>
                    <span className="text-xs font-bold text-gray-500 bg-gray-50 dark:bg-gray-700 dark:text-gray-300 px-2 py-1 rounded-lg">Reputación</span>
                  </div>
                  <h3 className="text-gray-500 dark:text-gray-400 font-medium text-sm">Calificación Promedio</h3>
                  <p className="text-4xl font-black text-gray-900 dark:text-white mt-2">
                    {profesionalInfo?.ratingAvg?.toFixed(1) || '0.0'}
                  </p>
                </div>

                {/* Presupuestos Realizados Counter Card */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-indigo-200/80 dark:border-indigo-800/60 group hover:border-indigo-400 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-3 bg-indigo-50 dark:bg-indigo-900/40 rounded-2xl text-indigo-600 dark:text-indigo-400">
                        <FileText size={24} />
                      </div>
                      <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 rounded-lg">
                        Guardado
                      </span>
                    </div>
                    <h3 className="text-gray-500 dark:text-gray-400 font-medium text-sm">Presupuestos Realizados</h3>
                    <p className="text-4xl font-black text-indigo-600 dark:text-indigo-400 mt-2">
                      {presupuestosCount}
                    </p>
                  </div>
                  <Link
                    to="/presupuestar"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <span>+ Crear nuevo por pasos</span>
                    <ChevronRight size={14} />
                  </Link>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 group hover:border-indigo-300 transition-all flex flex-col items-center justify-center text-center">
                  <div className="mb-4">
                    <QRCodeCanvas 
                      id="prof-qr-code"
                      value={`${window.location.origin}/profesional/${currentUser.uid}`}
                      size={120}
                      level="H"
                      includeMargin={false}
                      className="rounded-xl"
                    />
                  </div>
                  <h3 className="text-gray-900 dark:text-white font-bold text-sm">Tu Código QR</h3>
                  <p className="text-xs text-gray-500 mb-4">Escanealo para ver tu perfil</p>
                  <button 
                    onClick={() => {
                      const canvas = document.getElementById('prof-qr-code') as HTMLCanvasElement;
                      if (canvas) {
                        const url = canvas.toDataURL('image/png');
                        const link = document.createElement('a');
                        link.download = `QR-BahiaOficios-${currentUser.nombre}.png`;
                        link.href = url;
                        link.click();
                      }
                    }}
                    className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 px-3 py-1.5 rounded-lg border border-indigo-100 dark:border-indigo-800 transition-colors"
                  >
                    Descargar QR
                  </button>
                </div>

                {/* FCM Push Notifications Status Card */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 group hover:border-indigo-300 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-3 bg-indigo-50 dark:bg-indigo-900/40 rounded-2xl text-indigo-600 dark:text-indigo-400">
                        <Bell size={24} />
                      </div>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        fcmStatus?.isEnabled
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}>
                        {fcmStatus?.isEnabled ? 'Alertas Activas' : 'Alertas Inactivas'}
                      </span>
                    </div>
                    <h3 className="text-gray-900 dark:text-white font-bold text-base">Alertas Push (FCM)</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                      Recibí avisos inmediatos en tu celular o PC cuando te asignen un pedido de presupuesto o te escriban.
                    </p>
                  </div>
                  
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center gap-2">
                    {!fcmStatus?.isEnabled ? (
                      <button
                        type="button"
                        onClick={handleToggleFcm}
                        disabled={activatingFcm}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 px-3 rounded-xl transition-all shadow-xs disabled:opacity-50"
                      >
                        {activatingFcm ? 'Activando...' : 'Activar Notificaciones'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleFcm}
                        disabled={activatingFcm}
                        className="w-full border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs font-bold py-2 px-3 rounded-xl transition-colors"
                      >
                        Probar Alerta Push
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Weekly Performance Evolution Chart: Views vs Inquiries (Recharts) */}
              <ProfessionalWeeklyPerformanceChart 
                professional={currentUser} 
                onNavigateToQuotes={() => setActiveTab('pedidos')} 
              />

              {/* Generación de Reporte Mensual en Formato PDF */}
              <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 rounded-3xl p-6 sm:p-8 text-white border border-indigo-800/80 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="p-3.5 bg-indigo-600/30 text-indigo-300 rounded-2xl border border-indigo-500/30 shrink-0">
                    <FileDown size={28} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="bg-indigo-500/20 text-indigo-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border border-indigo-400/20">
                        Documento Oficial Descargable
                      </span>
                      <span className="text-xs text-indigo-200 font-medium">
                        Auditoría Bahía Blanca
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold">Reporte Mensual de Rendimiento (PDF)</h3>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
                      Generá y descargá tu informe formal en formato PDF con las métricas de clics recibidos a WhatsApp, vistas reales al perfil, tasa de conversión y reputación promedio vecinal.
                    </p>
                  </div>
                </div>

                <div className="shrink-0 w-full md:w-auto flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadMonthlyPdf()}
                    disabled={generatingPdf}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-sm font-bold rounded-2xl shadow-lg shadow-indigo-950 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <FileText size={18} />
                    <span>{generatingPdf ? 'Generando PDF Oficial...' : 'Descargar Reporte Mensual (PDF)'}</span>
                  </button>
                </div>
              </div>

              {/* VIP Promotion */}
              {!profesionalInfo?.isVip && (
                <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800 shadow-sm">
                  <div className="text-center md:text-left">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 bg-slate-800 px-3 py-1 rounded-full mb-2 border border-slate-700">
                      <Crown size={14} /> Membresía VIP Bahía Blanca
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold mb-1">Destacá tu perfil profesional</h3>
                    <p className="text-slate-300 text-sm max-w-xl">Aparecé en los primeros resultados de búsqueda de Bahía Blanca y multiplicá tus contactos directos por WhatsApp.</p>
                  </div>
                  <div className="shrink-0">
                    <VipButton />
                  </div>
                </div>
              )}

              {/* Trade Discounts Info */}
              <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-indigo-100 dark:bg-indigo-800 rounded-2xl text-indigo-600 dark:text-indigo-400">
                    <Tag size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-100">Beneficios para el Gremio</h3>
                    <p className="text-sm text-indigo-700 dark:text-indigo-300">
                      Muchos comercios ofrecen descuentos exclusivos a profesionales de <strong>Bahía Oficios</strong>.
                    </p>
                  </div>
                </div>
                <div className="text-center md:text-right">
                  <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium mb-2 italic">
                    * Para acceder, mencioná que venís de la web y mostrá tu perfil.
                  </p>
                  <Link 
                    to="/beneficios" 
                    className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors"
                  >
                    Ver Comercios Adheridos
                  </Link>
                </div>
              </div>

              {/* Tarjetas de Garantía Vecinal Dorada y Red de Cuadrillas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-6 rounded-3xl bg-gradient-to-br from-amber-50 via-yellow-50/70 to-amber-100/60 dark:from-amber-950/40 dark:via-slate-800 dark:to-amber-900/20 border-2 border-amber-300/80 dark:border-amber-700/60 flex flex-col justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-amber-950 shrink-0 shadow-sm">
                      <Award size={24} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        Sello Dorado de Confianza
                      </span>
                      <h3 className="text-lg font-black text-amber-950 dark:text-amber-100">
                        Garantía Vecinal Bahía Oficios
                      </h3>
                      <p className="text-xs text-amber-900/80 dark:text-amber-200/80 mt-1">
                        {profesionalInfo?.garantiaVecinal?.activa
                          ? `Tenés activo tu distintivo dorado de ${profesionalInfo.garantiaVecinal.dias} días de respaldo por escrito.`
                          : 'Activá 30, 60 o 90 días de respaldo por escrito para destacar con el sello dorado en tu perfil.'}
                      </p>
                    </div>
                  </div>
                  {profesionalInfo?.garantiaVecinal?.activa && (
                    <GarantiaVecinalBadge garantia={profesionalInfo.garantiaVecinal} variant="hero" />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProfileSection('profesional');
                      setActiveTab('perfil');
                    }}
                    className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-amber-950 font-black text-xs transition-colors cursor-pointer"
                  >
                    <span>{profesionalInfo?.garantiaVecinal?.activa ? 'Editar Garantía' : 'Activar Sello Dorado'}</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="p-6 rounded-3xl bg-gradient-to-br from-sky-50 via-white to-indigo-50/60 dark:from-sky-950/30 dark:via-slate-800 dark:to-indigo-950/20 border-2 border-sky-200/80 dark:border-sky-800/60 flex flex-col justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="p-3 rounded-2xl bg-sky-600 text-white shrink-0 shadow-sm">
                      <Users size={24} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
                        Equipos Multidisciplinarios
                      </span>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white">
                        Mi Cuadrilla de Confianza
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {Array.isArray(profesionalInfo?.cuadrilla) && profesionalInfo.cuadrilla.length > 0
                          ? `Tenés ${profesionalInfo.cuadrilla.length} colega${profesionalInfo.cuadrilla.length === 1 ? '' : 's'} vinculado${profesionalInfo.cuadrilla.length === 1 ? '' : 's'} visible${profesionalInfo.cuadrilla.length === 1 ? '' : 's'} en tu perfil público.`
                          : 'Vinculá a tu electricista, plomero o gasista de confianza para mostrarse juntos en tu perfil.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('cuadrilla')}
                    className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    <Users size={14} />
                    <span>Gestionar Mi Cuadrilla</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {/* Recent Activity / Pedidos */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Pedidos Recientes</h2>
                  <button onClick={() => setActiveTab('pedidos')} className="text-indigo-600 font-bold text-sm hover:underline">Ver todos</button>
                </div>
                <QuoteRequestsList limitCount={3} />
              </div>
            </div>
          )}

          {activeTab === 'cuadrilla' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <CuadrillaManager />
            </div>
          )}

          {activeTab === 'perfil' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <Profile initialSection={activeProfileSection as any} />
            </div>
          )}

          {activeTab === 'estadisticas' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Estadísticas Detalladas</h2>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Análisis de rendimiento, búsquedas bahienses y conversión en WhatsApp.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadMonthlyPdf()}
                  disabled={generatingPdf}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <FileDown size={16} />
                  <span>{generatingPdf ? 'Generando PDF...' : 'Exportar Reporte Mensual (PDF)'}</span>
                </button>
              </div>
              
              <ProfessionalWeeklyPerformanceChart 
                professional={currentUser} 
                onNavigateToQuotes={() => setActiveTab('pedidos')} 
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-xl font-bold mb-6">Vistas vs Clics</h3>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={statsData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Area type="monotone" dataKey="vistas" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.1} />
                        <Area type="monotone" dataKey="clics" stroke="#10b981" fill="#10b981" fillOpacity={0.1} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700">
                  <h3 className="text-xl font-bold mb-6">Tasa de Conversión</h3>
                  <div className="flex flex-col items-center justify-center h-80">
                    <div className="relative w-48 h-48 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="96"
                          cy="96"
                          r="88"
                          stroke="currentColor"
                          strokeWidth="16"
                          fill="transparent"
                          className="text-gray-100 dark:text-gray-700"
                        />
                        <circle
                          cx="96"
                          cy="96"
                          r="88"
                          stroke="currentColor"
                          strokeWidth="16"
                          fill="transparent"
                          strokeDasharray={552}
                          strokeDashoffset={552 - (552 * (profesionalInfo?.whatsappClicks || 0) / (profesionalInfo?.profileViews || 1))}
                          className="text-indigo-600"
                        />
                      </svg>
                      <div className="absolute text-center">
                        <span className="text-4xl font-black text-gray-900 dark:text-white">
                          {((profesionalInfo?.whatsappClicks || 0) / (profesionalInfo?.profileViews || 1) * 100).toFixed(1)}%
                        </span>
                        <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Conversión</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 mt-8 text-center max-w-xs">
                      De cada 100 personas que ven tu perfil, {((profesionalInfo?.whatsappClicks || 0) / (profesionalInfo?.profileViews || 1) * 100).toFixed(0)} te contactan.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mis-presupuestos' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <ProfessionalMyQuotes />
            </div>
          )}

          {activeTab === 'trabajos' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <TrabajosSolicitados />
            </div>
          )}

          {activeTab === 'pedidos' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">Gestión de Pedidos</h2>
              <QuoteRequestsList />
            </div>
          )}

          {activeTab === 'reseñas' && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">Tus Reseñas</h2>
              <ReviewsList />
            </div>
          )}

          {activeTab === 'favoritos' && (
            <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 animate-in fade-in slide-in-from-right-4 duration-500">
              <UserFavoritesSection />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

const ReviewsList: React.FC = () => {
  const { currentUser } = useAuth();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    const fetchReviews = async () => {
      if (!currentUser) return;
      try {
        const q = query(
          collection(db, 'resenas'),
          where('profesionalId', '==', currentUser.uid),
          orderBy('fecha', 'desc')
        );
        const snapshot = await getDocs(q);
        setReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error("Error fetching reviews:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, [currentUser]);

  const handleReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    try {
      const reviewRef = doc(db, 'resenas', reviewId);
      await updateDoc(reviewRef, {
        respuestaProfesional: {
          texto: replyText,
          fecha: new Date().toISOString()
        }
      });
      
      setReviews(reviews.map(r => {
        if (r.id === reviewId) {
          return {
            ...r,
            respuestaProfesional: {
              texto: replyText,
              fecha: new Date().toISOString()
            }
          };
        }
        return r;
      }));
      
      setReplyingTo(null);
      setReplyText('');
    } catch (error) {
      console.error("Error replying to review:", error);
    }
  };

  if (loading) return (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-100 dark:border-gray-700 space-y-4">
          <div className="flex items-center gap-4">
            <Skeleton className="w-10 h-10 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-3 w-1/6" />
            </div>
          </div>
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
  if (reviews.length === 0) return (
    <div className="bg-white dark:bg-gray-800 p-12 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700 text-center">
      <Star size={48} className="mx-auto text-gray-300 mb-4" />
      <p className="text-gray-500">Aún no tenés reseñas. ¡Hacé un buen trabajo para recibirlas!</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {reviews.map(review => (
        <div key={review.id} className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-bold">
                {review.clienteNombre?.charAt(0)}
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white">{review.clienteNombre}</h4>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      size={14} 
                      className={i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'} 
                    />
                  ))}
                  <span className="text-xs text-gray-500 ml-2">
                    {review.fecha?.toDate ? new Date(review.fecha.toDate()).toLocaleDateString() : 'Reciente'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <p className="text-gray-700 dark:text-gray-300 text-sm mb-4 leading-relaxed italic">
            "{review.comentario}"
          </p>

          {review.fotos && review.fotos.length > 0 && (
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
              {review.fotos.map((foto: string, idx: number) => (
                <CachedImage 
                  key={idx} 
                  src={foto} 
                  alt={`Trabajo ${idx}`} 
                  className="w-24 h-24 object-cover rounded-xl border border-gray-100 dark:border-gray-700 flex-shrink-0"
                  containerClassName="w-24 h-24 flex-shrink-0"
                  loading="lazy"
                />
              ))}
            </div>
          )}

          {review.badges && review.badges.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {review.badges.map((badge: string) => (
                <span key={badge} className="px-2 py-1 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold rounded-lg border border-indigo-100 dark:border-indigo-800">
                  {badge}
                </span>
              ))}
            </div>
          )}

          {review.respuestaProfesional ? (
            <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-900/50 rounded-2xl border-l-4 border-indigo-500">
              <div className="flex items-center gap-2 mb-1">
                <MessageCircle size={14} className="text-indigo-600" />
                <span className="text-xs font-bold text-indigo-600">Tu respuesta</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">{review.respuestaProfesional.texto}</p>
            </div>
          ) : (
            <div className="mt-4">
              {replyingTo === review.id ? (
                <div className="space-y-3 animate-in slide-in-from-top-2 duration-300">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Escribí una respuesta amable..."
                    className="w-full p-3 text-sm border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 outline-none focus:ring-2 focus:ring-indigo-500"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReply(review.id)}
                      className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition-all"
                    >
                      Enviar Respuesta
                    </button>
                    <button
                      onClick={() => setReplyingTo(null)}
                      className="px-4 py-2 text-gray-500 text-xs font-bold hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setReplyingTo(review.id)}
                  className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                >
                  <MessageCircle size={14} /> Responder reseña
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const QuoteRequestsList: React.FC<{ limitCount?: number }> = ({ limitCount }) => {
  const { currentUser } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [requiresDeposit, setRequiresDeposit] = useState(false);

  useEffect(() => {
    const fetchRequests = async () => {
      if (!currentUser) return;
      try {
        setLoading(true);
        const q = query(
          collection(db, 'quoteRequests'),
          where('profesionalesAsignados', 'array-contains', currentUser.uid)
        );
        const snapshot = await getDocs(q);
        let reqs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Sort client-side by fecha desc
        reqs.sort((a: any, b: any) => {
          const dateA = a.fecha?.toDate?.() || new Date(0);
          const dateB = b.fecha?.toDate?.() || new Date(0);
          return dateB.getTime() - dateA.getTime();
        });
        
        if (limitCount) {
          reqs = reqs.slice(0, limitCount);
        }
        
        setRequests(reqs);
      } catch (error) {
        console.error("Error fetching quote requests:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, [currentUser, limitCount]);

  const handleRespond = async (requestId: string) => {
    if (!currentUser || !price || !message) return;
    try {
      const requestRef = doc(db, 'quoteRequests', requestId);
      await updateDoc(requestRef, {
        respuestas: arrayUnion({
          profesionalId: currentUser.uid,
          profesionalNombre: currentUser.nombre,
          precio: price,
          mensaje: message,
          requiresDeposit: requiresDeposit,
          fecha: new Date().toISOString()
        })
      });
      
      // Update local state
      setRequests(requests.map(req => {
        if (req.id === requestId) {
          return {
            ...req,
            respuestas: [...(req.respuestas || []), { profesionalId: currentUser.uid }]
          };
        }
        return req;
      }));
      
      setRespondingTo(null);
      setPrice('');
      setMessage('');
      setRequiresDeposit(false);
      alert("Respuesta enviada correctamente.");
    } catch (error) {
      console.error("Error responding to quote request:", error);
      alert("Hubo un error al enviar tu respuesta.");
    }
  };

  if (loading) return (
    <div className="space-y-4">
      {[...Array(2)].map((_, i) => (
        <div key={i} className="bg-white dark:bg-gray-800 p-6 rounded-3xl border border-gray-100 dark:border-gray-700 space-y-4">
          <div className="flex justify-between">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-16 w-full rounded-xl" />
          <div className="flex justify-end">
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
  if (requests.length === 0) return <div className="text-gray-500 p-8 bg-white dark:bg-gray-800 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700 text-center">No hay solicitudes nuevas en tu rubro.</div>;

  return (
    <div className="grid grid-cols-1 gap-6">
      {requests.map(req => {
        const respuestasCount = req.respuestas?.length || 0;
        const hasResponded = req.respuestas?.some((r: any) => r.profesionalId === currentUser?.uid);
        const canRespond = respuestasCount < 3 && !hasResponded;

        return (
          <div key={req.id} className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all">
            <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center font-bold text-xl">
                  {req.clienteNombre?.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white">Solicitud de {req.clienteNombre}</h3>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span className="flex items-center gap-1"><MapPin size={14} /> {req.zona}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Clock size={14} /> {new Date(req.fecha?.toDate()).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${respuestasCount >= 3 ? 'bg-red-50 text-red-600' : 'bg-indigo-50 text-indigo-600'}`}>
                  {respuestasCount}/3 Respuestas
                </span>
                {hasResponded && (
                  <span className="bg-green-50 text-green-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                    <CheckCircle size={12} /> Respondido
                  </span>
                )}
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl mb-6">
              <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">{req.descripcion}</p>
            </div>
            
            {!hasResponded && canRespond && respondingTo !== req.id && (
              <button 
                onClick={() => setRespondingTo(req.id)}
                className="w-full sm:w-auto bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 dark:shadow-none active:scale-95 flex items-center justify-center gap-2"
              >
                <Send size={18} /> Responder Presupuesto
              </button>
            )}

            {!hasResponded && !canRespond && (
              <div className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 p-4 rounded-2xl text-sm font-medium flex items-center gap-2">
                <AlertCircle size={18} />
                Esta solicitud ya alcanzó el límite de 3 respuestas.
              </div>
            )}

            {respondingTo === req.id && (
              <div className="space-y-6 mt-6 border-t border-gray-100 dark:border-gray-700 pt-6 animate-in slide-in-from-top-4 duration-300">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Precio Estimado ($)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                      <input 
                        type="number" 
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full pl-8 pr-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Ej. 15000"
                      />
                    </div>
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-3 cursor-pointer p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700 w-full">
                      <input
                        type="checkbox"
                        checked={requiresDeposit}
                        onChange={(e) => setRequiresDeposit(e.target.checked)}
                        className="w-5 h-5 text-indigo-600 border-gray-300 rounded-lg focus:ring-indigo-500"
                      />
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
                        Pedir seña de $10.000
                      </span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Mensaje al cliente</label>
                  <textarea 
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    rows={3}
                    placeholder="Hola, puedo hacer este trabajo. Tengo disponibilidad para el..."
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button 
                    onClick={() => handleRespond(req.id)}
                    className="flex-1 bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 dark:shadow-none active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Send size={18} /> Enviar Presupuesto
                  </button>
                  <button 
                    onClick={() => setRespondingTo(null)}
                    className="px-8 py-3 rounded-xl font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
