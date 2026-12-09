import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Wrench,
  CheckCircle2,
  MessageCircle,
  FileText,
  ShieldCheck,
  MapPin,
  Star,
  ArrowRight,
  Sparkles,
  Users,
  Smartphone,
  Clock,
  BadgeCheck,
  Award,
  Zap,
  TrendingUp
} from 'lucide-react';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { PROFESSIONS, ZONAS } from '../constants';
import { getDescriptionTemplatesForRubro } from '../utils/rubroTemplates';
import { getPresupuestosCount } from '../utils/presupuestosStorage';
import { GarantiaVecinalBadge } from './GarantiaVecinalBadge';
import { useAuth } from '../context/AuthContext';

const POPULAR_BARRIOS = [
  'Centro',
  'Universitario',
  'Villa Mitre',
  'Pacífico',
  'Palihue',
  'Patagonia',
  'Ing. White',
  'Bella Vista'
];

const HOT_TRADES = [
  'Electricista',
  'Plomero',
  'Gasista',
  'Albañil',
  'Pintor',
  'Aire Acondicionado',
  'Techista',
  'Herrero'
];

export const ProfessionalLandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  // Interactive Live Preview state
  const [previewName, setPreviewName] = useState('');
  const [previewRubro, setPreviewRubro] = useState('Electricista');
  const [previewZona, setPreviewZona] = useState('Centro');
  const [previewPhone, setPreviewPhone] = useState('');
  const [previewGarantia, setPreviewGarantia] = useState(true);
  const [previewUrgencias, setPreviewUrgencias] = useState(false);

  // Real platform metrics
  const [proCount, setProCount] = useState<number | null>(null);
  const [presupuestosGlobal, setPresupuestosGlobal] = useState<number>(0);

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const prosQuery = query(collection(db, 'usuarios'), where('rol', '==', 'profesional'));
        const snap = await getCountFromServer(prosQuery);
        if (active) setProCount(snap.data().count);
      } catch {
        // ignore if offline or rules restrict count
      }
      try {
        const counts = await getPresupuestosCount(currentUser?.uid);
        if (active) setPresupuestosGlobal(counts.globalCount);
      } catch {
        // ignore
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, [currentUser?.uid]);

  const handleStartSignup = () => {
    const params = new URLSearchParams();
    params.set('role', 'profesional');
    if (previewName.trim()) params.set('nombre', previewName.trim());
    if (previewRubro) params.set('rubro', previewRubro);
    if (previewZona) params.set('zona', previewZona);
    if (previewPhone.trim()) params.set('telefono', previewPhone.trim());
    if (previewGarantia) params.set('garantia', 'true');
    if (previewUrgencias) params.set('urgencias', 'true');
    navigate(`/signup?${params.toString()}`);
  };

  const displayName = previewName.trim() || 'Tu Nombre y Apellido';
  const autoDescription = getDescriptionTemplatesForRubro(previewRubro)[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-24 sm:pb-16">
      {/* HERO SECTION */}
      <section className="relative bg-slate-900 text-white overflow-hidden border-b border-slate-800">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:18px_18px]" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold mb-5">
              <Sparkles size={14} />
              <span>100% Gratis • Sin comisiones • Exclusivo Bahía Blanca</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-5">
              ¿Tenés un oficio? Conseguí más trabajos en{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">
                Bahía Blanca
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 mb-8 max-w-2xl mx-auto leading-relaxed">
              Creá tu perfil en <strong>30 segundos</strong> desde el celular. Los vecinos de tu barrio te escriben directo a tu WhatsApp y vos te quedás con el 100% de cada trabajo.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              {currentUser?.rol === 'profesional' ? (
                <Link
                  to="/dashboard-profesional"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold px-7 py-4 rounded-xl text-base shadow-lg shadow-emerald-500/20 transition-all"
                >
                  <span>Ir a mi Panel Profesional</span>
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleStartSignup}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-8 py-4 rounded-xl text-base shadow-lg shadow-emerald-500/25 transition-all cursor-pointer"
                >
                  <Wrench size={18} />
                  <span>Publicar mi Oficio Gratis</span>
                  <ArrowRight size={18} />
                </button>
              )}

              <a
                href="#vista-previa"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold px-6 py-4 rounded-xl text-sm transition-all"
              >
                <span>Ver cómo quedaría mi perfil</span>
              </a>
            </div>

            {/* 3 Pilares rápidos */}
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center mb-3">
                  <CheckCircle2 size={20} />
                </div>
                <h3 className="font-bold text-white text-sm mb-1">0% Comisión por trabajo</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  No cobramos porcentaje ni intermediamos pagos. Acordás y cobrás directo con el vecino.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
                <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center mb-3">
                  <MessageCircle size={20} />
                </div>
                <h3 className="font-bold text-white text-sm mb-1">Directo a tu WhatsApp</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Los clientes te encuentran por barrio y oficio y te escriben en un toque a tu teléfono.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center mb-3">
                  <FileText size={20} />
                </div>
                <h3 className="font-bold text-white text-sm mb-1">Presupuestos PDF y Tarjeta</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Armá presupuestos profesionales en PDF y descargá tu tarjeta lista para Estados de WhatsApp.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VISTA PREVIA EN VIVO */}
      <section id="vista-previa" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-800 mb-3">
            <Smartphone size={13} />
            Probá ahora sin registrarte
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Mirá cómo se vería tu ficha en Bahía Oficios
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Completá estos 3 datos y cuando toques el botón te los dejamos precargados para activar tu cuenta al instante.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Formulario interactivo */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Wrench size={18} className="text-indigo-600 dark:text-indigo-400" />
              Personalizá tu vista previa
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tu Nombre o Nombre Comercial
              </label>
              <input
                type="text"
                value={previewName}
                onChange={e => setPreviewName(e.target.value)}
                placeholder="Ej: Martín Gómez"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Tu Oficio Principal
                </label>
                <select
                  value={previewRubro}
                  onChange={e => setPreviewRubro(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                >
                  {PROFESSIONS.map(p => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Tu Barrio / Zona
                </label>
                <select
                  value={previewZona}
                  onChange={e => setPreviewZona(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                >
                  {ZONAS.map(z => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tu WhatsApp (opcional para la prueba)
              </label>
              <input
                type="tel"
                value={previewPhone}
                onChange={e => setPreviewPhone(e.target.value)}
                placeholder="Ej: 2914123456"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={previewGarantia}
                  onChange={e => setPreviewGarantia(e.target.checked)}
                  className="h-4 w-4 text-amber-600 rounded"
                />
                <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                  Incluir Garantía Vecinal (30 días)
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={previewUrgencias}
                  onChange={e => setPreviewUrgencias(e.target.checked)}
                  className="h-4 w-4 text-rose-600 rounded"
                />
                <span className="text-xs font-bold text-rose-900 dark:text-rose-300">
                  Atiendo Urgencias 24hs
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleStartSignup}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-4 px-6 rounded-xl text-sm sm:text-base shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <span>Crear este perfil gratis en 30 seg</span>
              <ArrowRight size={18} />
            </button>
          </div>

          {/* Tarjeta en vivo */}
          <div className="lg:col-span-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border-2 border-indigo-200 dark:border-indigo-900/70 overflow-hidden">
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-5 py-3 flex items-center justify-between text-xs text-indigo-200 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles size={13} className="text-amber-300" />
                  Así te ven los vecinos en el directorio
                </span>
                <span className="text-emerald-400 font-bold">● Disponible</span>
              </div>

              <div className="p-6">
                <div className="flex items-start gap-4">
                  <img
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=4f46e5&color=fff&size=160`}
                    alt={displayName}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-indigo-100 dark:border-slate-700 shadow-sm shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
                        {displayName}
                      </h4>
                      <BadgeCheck size={18} className="text-sky-500 shrink-0" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                        <Wrench size={11} />
                        {previewRubro}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
                        <MapPin size={12} />
                        {previewZona}, Bahía Blanca
                      </span>
                    </div>

                    <div className="flex items-center gap-1 mt-2 text-xs text-amber-500 font-bold">
                      {[1, 2, 3, 4, 5].map(s => (
                        <Star key={s} size={13} className="fill-amber-400 text-amber-400" />
                      ))}
                      <span className="text-slate-500 dark:text-slate-400 font-medium ml-1">
                        Nuevo perfil verificado
                      </span>
                    </div>
                  </div>
                </div>

                {/* Badges dinámicos */}
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  {previewGarantia && (
                    <GarantiaVecinalBadge
                      garantia={{ activa: true, dias: 30 }}
                      variant="pill"
                    />
                  )}
                  {previewUrgencias && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-bold">
                      <Zap size={11} />
                      Urgencias 24hs
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold">
                    <ShieldCheck size={11} />
                    Contacto Directo
                  </span>
                </div>

                <p className="mt-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-100 dark:border-slate-700/70">
                  {autoDescription}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-center gap-2 bg-emerald-500 text-white font-bold py-3 px-4 rounded-xl text-xs sm:text-sm shadow-xs">
                    <MessageCircle size={16} />
                    <span>WhatsApp Directo</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl text-xs sm:text-sm">
                    <FileText size={16} />
                    <span>Pedir Presupuesto</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRUEBA SOCIAL LOCAL */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">
                <TrendingUp size={14} />
                Demanda real en Bahía Blanca
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                Vecinos buscando oficios todos los días en tu zona
              </h3>
            </div>
            <div className="flex items-center gap-4">
              {proCount !== null && proCount > 0 && (
                <div className="px-4 py-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-center">
                  <div className="text-xl font-black text-indigo-700 dark:text-indigo-300">{proCount}+</div>
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">Oficios activos</div>
                </div>
              )}
              {presupuestosGlobal > 0 && (
                <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-center">
                  <div className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                    {presupuestosGlobal}+
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Presupuestos creados
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                Barrios con más consultas esta semana
              </p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_BARRIOS.map(b => (
                  <span
                    key={b}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                  >
                    <MapPin size={11} className="text-indigo-500" />
                    {b}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                Oficios más buscados por vecinos
              </p>
              <div className="flex flex-wrap gap-2">
                {HOT_TRADES.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setPreviewRubro(t);
                      document.getElementById('vista-previa')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800 text-xs font-bold hover:bg-indigo-100 transition-colors cursor-pointer"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HERRAMIENTAS GRATIS QUE INCLUYE TU CUENTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="text-center mb-8">
          <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Todo lo que te llevás gratis al registrarte
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Smartphone className="text-emerald-500 mb-3" size={24} />
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">
              Tarjeta para Estados de WhatsApp
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Generamos una imagen con tu nombre, oficio y código QR lista para publicar en tus Estados.
            </p>
          </div>

          <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Award className="text-amber-500 mb-3" size={24} />
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">
              Sello Garantía Vecinal
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Ofrecé 30, 60 o 90 días de respaldo escrito y destacate con insignia dorada frente a otros.
            </p>
          </div>

          <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Users className="text-sky-500 mb-3" size={24} />
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">
              Armá tu Cuadrilla
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Vinculá a tu plomero, electricista o pintor de confianza para tomar obras más grandes juntos.
            </p>
          </div>

          <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Clock className="text-indigo-500 mb-3" size={24} />
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">
              Presupuestador Paso a Paso
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Armá presupuestos en PDF con tu nombre y mandalos por WhatsApp en menos de 2 minutos.
            </p>
          </div>
        </div>
      </section>

      {/* STICKY MOBILE CTA BAR */}
      {currentUser?.rol !== 'profesional' && (
        <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-3 shadow-2xl">
          <button
            type="button"
            onClick={handleStartSignup}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold py-3.5 px-5 rounded-xl text-sm shadow-md"
          >
            <Wrench size={17} />
            <span>Publicar mi Oficio Gratis (30 seg)</span>
            <ArrowRight size={17} />
          </button>
        </div>
      )}
    </div>
  );
};
