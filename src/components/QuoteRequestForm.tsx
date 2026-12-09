import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { PROFESSIONS, ZONAS } from '../constants';
import {
  Send,
  CheckCircle,
  AlertCircle,
  Briefcase,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Wrench,
  FileText,
  Phone,
  Camera,
  Check,
  Sparkles,
  User as UserIcon,
  PlusCircle
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { QuoteMediaUploader } from './QuoteMediaUploader';
import { CompressedMediaItem } from '../utils/mediaCompressor';
import {
  getLocalPresupuestosCount,
  getPresupuestosCount,
  incrementPresupuestosCounter
} from '../utils/presupuestosStorage';

const WIZARD_STEPS = [
  { id: 1, title: 'Servicio y Zona', subtitle: 'Qué necesitás y dónde', icon: MapPin },
  { id: 2, title: 'Detalle y Fotos', subtitle: 'Contanos el trabajo', icon: FileText },
  { id: 3, title: 'Contacto y Envío', subtitle: 'Revisá y enviá', icon: Send }
] as const;

export const QuoteRequestForm: React.FC = () => {
  const { currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const targetProfId = searchParams.get('profesionalId');

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [formData, setFormData] = useState({
    rubro: '',
    zona: '',
    descripcion: '',
    telefono: ''
  });
  const [mediaList, setMediaList] = useState<CompressedMediaItem[]>([]);
  const [targetProfessional, setTargetProfessional] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loadingProf, setLoadingProf] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [presupuestosCount, setPresupuestosCount] = useState<{ userCount: number; globalCount: number }>(() =>
    getLocalPresupuestosCount()
  );

  useEffect(() => {
    let active = true;
    const syncCount = async () => {
      const counts = await getPresupuestosCount(currentUser?.uid);
      if (active) setPresupuestosCount(counts);
    };
    syncCount();

    const handleCountUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<{ userCount: number; globalCount: number }>).detail;
      if (detail) setPresupuestosCount(detail);
    };
    window.addEventListener('presupuestos_count_updated', handleCountUpdated);
    return () => {
      active = false;
      window.removeEventListener('presupuestos_count_updated', handleCountUpdated);
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    const fetchTargetProf = async () => {
      if (!targetProfId) return;
      setLoadingProf(true);
      try {
        const profDoc = await getDoc(doc(db, 'usuarios', targetProfId));
        if (profDoc.exists()) {
          const data = profDoc.data();
          setTargetProfessional({ id: profDoc.id, ...data });
          setFormData(prev => ({
            ...prev,
            rubro: data.profesionalInfo?.rubro || prev.rubro,
            zona: data.zona || prev.zona
          }));
        }
      } catch (err) {
        console.error('Error fetching target professional:', err);
      } finally {
        setLoadingProf(false);
      }
    };
    fetchTargetProf();
  }, [targetProfId]);

  useEffect(() => {
    const urlRubro = searchParams.get('rubro');
    const urlZona = searchParams.get('zona');
    const urlDesc = searchParams.get('descripcion') || searchParams.get('detalle');

    if (urlRubro || urlZona || urlDesc) {
      setFormData(prev => ({
        ...prev,
        rubro: urlRubro || prev.rubro,
        zona: urlZona || prev.zona,
        descripcion: urlDesc || prev.descripcion
      }));
    }
  }, [searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!formData.rubro) {
        setError('Seleccioná el rubro o servicio que necesitás para continuar.');
        return false;
      }
      if (!formData.zona) {
        setError('Seleccioná tu zona o barrio en Bahía Blanca para continuar.');
        return false;
      }
    }
    if (step === 2) {
      if (!formData.descripcion.trim() || formData.descripcion.trim().length < 10) {
        setError('Describí brevemente el trabajo a realizar (al menos 10 caracteres).');
        return false;
      }
    }
    setError('');
    return true;
  };

  const handleNextStep = () => {
    if (!validateStep(currentStep)) return;
    setCurrentStep(prev => Math.min(3, prev + 1));
  };

  const handlePrevStep = () => {
    setError('');
    setCurrentStep(prev => Math.max(1, prev - 1));
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      setError('');
      setCurrentStep(targetStep);
      return;
    }
    // Validate intermediate steps before jumping forward
    for (let s = currentStep; s < targetStep; s++) {
      if (!validateStep(s)) return;
    }
    setCurrentStep(targetStep);
  };

  const handleResetForm = () => {
    setFormData({
      rubro: targetProfessional?.profesionalInfo?.rubro || '',
      zona: targetProfessional?.zona || '',
      descripcion: '',
      telefono: ''
    });
    setMediaList([]);
    setCurrentStep(1);
    setError('');
    setSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setError('Debes iniciar sesión para solicitar un presupuesto.');
      return;
    }

    if (currentStep < 3) {
      handleNextStep();
      return;
    }

    if (!formData.rubro || !formData.zona || !formData.descripcion.trim()) {
      setError('Por favor, completa todos los campos obligatorios.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let assignedProfessionals: string[] = [];

      if (targetProfId) {
        assignedProfessionals = [targetProfId];
      } else {
        const profQuery = query(
          collection(db, 'usuarios'),
          where('rol', '==', 'profesional'),
          where('zona', '==', formData.zona)
        );

        const profSnapshot = await getDocs(profQuery);

        const matchedProfessionals = profSnapshot.docs
          .map(d => ({ id: d.id, ...d.data() } as any))
          .filter(
            prof =>
              prof.profesionalInfo?.rubro === formData.rubro ||
              (prof.profesionalInfo?.rubros && prof.profesionalInfo.rubros.includes(formData.rubro))
          )
          .sort((a, b) => (b.profesionalInfo?.ratingAvg || 0) - (a.profesionalInfo?.ratingAvg || 0));

        const topProfessionals = matchedProfessionals.slice(0, 10);
        assignedProfessionals = topProfessionals.map(p => p.id);
      }

      if (assignedProfessionals.length === 0) {
        setError(
          'No encontramos profesionales en ese rubro y zona por el momento. Intenta cambiar la zona o buscar en el directorio.'
        );
        setLoading(false);
        return;
      }

      const quoteRef = await addDoc(collection(db, 'quoteRequests'), {
        clienteId: currentUser.uid,
        clienteNombre: currentUser.nombre,
        clienteEmail: currentUser.email,
        clienteTelefono: formData.telefono,
        rubro: formData.rubro,
        zona: formData.zona,
        descripcion: formData.descripcion.trim(),
        archivosAdjuntos: mediaList,
        fotos: mediaList.filter(m => m.type === 'foto').map(m => m.url),
        videos: mediaList
          .filter(m => m.type === 'video')
          .map(m => ({
            url: m.url,
            posterUrl: m.posterUrl,
            duration: m.duration,
            expiresAt: m.expiresAt
          })),
        fecha: serverTimestamp(),
        estado: 'pendiente',
        profesionalesAsignados: assignedProfessionals,
        respuestas: []
      });

      // Guardar incremento en contador persistente de presupuestos realizados
      const updatedCount = await incrementPresupuestosCounter(
        currentUser.uid,
        currentUser.rol === 'profesional'
      );
      setPresupuestosCount(updatedCount);

      // Notificar a los profesionales asignados
      for (const profId of assignedProfessionals) {
        await addDoc(collection(db, 'notificaciones'), {
          userId: profId,
          tipo: 'nueva_solicitud',
          titulo: 'Nueva solicitud de presupuesto',
          mensaje: `Hay una nueva solicitud de presupuesto para ${formData.rubro} en tu zona (${formData.zona}).`,
          leida: false,
          fecha: serverTimestamp(),
          referenciaId: quoteRef.id
        });
      }

      setSuccess(true);
    } catch (err) {
      console.error('Error submitting quote request:', err);
      setError('Hubo un error al enviar tu solicitud. Por favor, intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto p-8 text-center bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center">
            <CheckCircle size={40} className="text-emerald-500" />
          </div>
        </div>
        <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-2">
          ¡Solicitud Enviada con Éxito!
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          {targetProfessional
            ? `Enviamos tu pedido directamente a ${targetProfessional.nombre}. Te responderá a la brevedad.`
            : `Enviamos tu solicitud a profesionales de ${formData.rubro} en ${formData.zona}. Pronto recibirás presupuestos.`}
        </p>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-sm font-bold mb-8">
          <Sparkles size={16} />
          <span>
            Llevás {presupuestosCount.userCount}{' '}
            {presupuestosCount.userCount === 1 ? 'presupuesto realizado' : 'presupuestos realizados'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleResetForm}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <PlusCircle size={18} />
            Nueva Solicitud
          </button>
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  // Si el usuario no está autenticado, pedir registrarse o iniciar sesión
  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden text-center p-8 sm:p-10">
        <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Briefcase size={32} />
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1 rounded-full mb-3 border border-indigo-100 dark:border-indigo-900">
          <ShieldAlert size={14} className="text-indigo-600 dark:text-indigo-400" />
          <span>Acceso Requerido</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-3">
          Registrate para solicitar un trabajo
        </h2>
        <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base mb-6 leading-relaxed">
          Para solicitar presupuestos a profesionales verificados en Bahía Blanca necesitás tener una cuenta.
          Crear tu cuenta es <strong>100% gratuito</strong> y te permitirá recibir cotizaciones directas y coordinar visitas.
        </p>

        <div className="bg-slate-50 dark:bg-slate-700/40 rounded-2xl p-4 mb-6 text-left border border-slate-200/70 dark:border-slate-700 text-xs sm:text-sm text-slate-700 dark:text-slate-300 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <CheckCircle size={16} className="text-emerald-500 shrink-0" />
            <span>Sin costo ni comisiones intermedias</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle size={16} className="text-emerald-500 shrink-0" />
            <span>Recibí presupuestos de profesionales verificados de tu barrio</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle size={16} className="text-emerald-500 shrink-0" />
            <span>Chateá directo o contactá por WhatsApp para acordar la visita</span>
          </div>
        </div>

        <div className="space-y-3">
          <Link
            to="/signup?redirect=%2Fsolicitar-presupuesto&motivo=solicitar_trabajo"
            className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-6 rounded-xl text-sm sm:text-base shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
          >
            <span>Crear Cuenta Gratis</span>
            <ArrowRight size={18} />
          </Link>
          <Link
            to="/login?redirect=%2Fsolicitar-presupuesto&motivo=solicitar_trabajo"
            className="w-full inline-flex items-center justify-center py-3 px-6 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 font-bold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Ya tengo cuenta, Iniciar Sesión
          </Link>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round((currentStep / WIZARD_STEPS.length) * 100);

  return (
    <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Encabezado */}
      <div className="bg-slate-900 p-6 sm:p-8 text-white border-b border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 px-3 py-1 rounded-full">
            Paso {currentStep} de {WIZARD_STEPS.length}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 text-slate-200 border border-white/15 px-3 py-1 rounded-full">
            <Sparkles size={13} className="text-amber-300" />
            {presupuestosCount.userCount}{' '}
            {presupuestosCount.userCount === 1 ? 'presupuesto realizado' : 'presupuestos realizados'}
          </span>
        </div>

        <h2 className="text-2xl font-extrabold mb-1.5">Solicitar Presupuesto Paso a Paso</h2>
        <p className="text-slate-300 text-sm">
          Completá 3 pasos simples para recibir cotizaciones de profesionales verificados en Bahía Blanca.
        </p>

        {/* Barra de progreso */}
        <div className="mt-5 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Stepper interactivo */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {WIZARD_STEPS.map(step => {
            const StepIcon = step.icon;
            const isCompleted = currentStep > step.id;
            const isActive = currentStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => handleStepClick(step.id)}
                className={`flex items-center gap-2 p-2.5 rounded-xl text-left transition-all border ${
                  isActive
                    ? 'bg-indigo-600/25 border-indigo-400/60 text-white'
                    : isCompleted
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
                    : 'bg-slate-800/70 border-slate-700/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                    isCompleted
                      ? 'bg-emerald-500 text-white'
                      : isActive
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {isCompleted ? <Check size={14} /> : <StepIcon size={14} />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{step.title}</div>
                  <div className="text-[10px] opacity-75 truncate hidden sm:block">{step.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Banner si está dirigido a un profesional específico */}
      {targetProfessional && !loadingProf && (
        <div className="mx-6 sm:mx-8 mt-6 p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center gap-3">
          {targetProfessional.fotoPerfil ? (
            <img
              src={targetProfessional.fotoPerfil}
              alt={targetProfessional.nombre}
              className="w-10 h-10 rounded-full object-cover border border-indigo-300"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <UserIcon size={18} />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 uppercase tracking-wide">
              Solicitud directa para
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {targetProfessional.nombre}{' '}
              {targetProfessional.profesionalInfo?.rubro ? `• ${targetProfessional.profesionalInfo.rubro}` : ''}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
        {error && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 p-4 rounded-xl flex items-center gap-2.5 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* PASO 1: Servicio y Zona */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-1">
                <Wrench size={18} className="text-indigo-600 dark:text-indigo-400" />
                ¿Qué oficio necesitás y en qué barrio?
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Con estos datos buscamos automáticamente a los mejores profesionales disponibles cerca tuyo.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  ¿Qué servicio necesitás? *
                </label>
                <select
                  name="rubro"
                  value={formData.rubro}
                  onChange={handleChange}
                  required
                  className="w-full p-3.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Seleccioná un rubro</option>
                  {PROFESSIONS.map(p => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  ¿En qué zona de Bahía Blanca? *
                </label>
                <select
                  name="zona"
                  value={formData.zona}
                  onChange={handleChange}
                  required
                  className="w-full p-3.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Seleccioná tu zona</option>
                  {ZONAS.map(z => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* PASO 2: Detalle del Trabajo y Fotos/Videos */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-1">
                <FileText size={18} className="text-indigo-600 dark:text-indigo-400" />
                Contanos qué hay que hacer
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Mientras más claro sea el detalle (y si sumás fotos o un video corto), más preciso será el presupuesto.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Descripción del problema o trabajo a realizar *
              </label>
              <textarea
                name="descripcion"
                value={formData.descripcion}
                onChange={handleChange}
                required
                rows={4}
                placeholder="Ej: Necesito instalar un aire acondicionado split de 3000 frigorías en un primer piso, ya cuento con las ménsulas..."
                className="w-full p-3.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 resize-none"
              />
              <div className="mt-1.5 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>Mínimo 10 caracteres</span>
                <span>{formData.descripcion.trim().length} caracteres</span>
              </div>
            </div>

            {/* Adjuntar fotos y videos cortos comprimidos con auto-borrado a 30 días */}
            <div className="pt-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                <Camera size={16} className="text-indigo-500" />
                <span>Fotos o video corto del lugar (opcional)</span>
              </div>
              <QuoteMediaUploader mediaList={mediaList} onChange={setMediaList} maxFiles={5} />
            </div>
          </div>
        )}

        {/* PASO 3: Contacto y Resumen */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-1">
                <Phone size={18} className="text-indigo-600 dark:text-indigo-400" />
                Contacto y Revisión Final
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Dejá tu WhatsApp si querés respuesta más rápida y verificá el resumen antes de enviar.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Teléfono / WhatsApp de contacto (opcional)
              </label>
              <input
                type="tel"
                name="telefono"
                value={formData.telefono}
                onChange={handleChange}
                placeholder="Ej: 291 4123456 (para coordinar por WhatsApp)"
                className="w-full p-3.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Tarjeta de resumen */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Resumen de tu Solicitud
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Editar datos
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-slate-200/70 dark:border-slate-700">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                    Rubro
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">{formData.rubro}</span>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-slate-200/70 dark:border-slate-700">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                    Zona
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">{formData.zona}</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-slate-200/70 dark:border-slate-700 text-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                    Trabajo solicitado
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Editar
                  </button>
                </div>
                <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line">{formData.descripcion}</p>
                {mediaList.length > 0 && (
                  <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    📎 {mediaList.length}{' '}
                    {mediaList.length === 1 ? 'archivo adjunto listo' : 'archivos adjuntos listos'}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Botones de navegación entre pasos */}
        <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 border-t border-gray-100 dark:border-gray-700">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrevStep}
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              <ArrowLeft size={18} />
              Paso Anterior
            </button>
          ) : (
            <div className="hidden sm:block" />
          )}

          {currentStep < 3 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-7 rounded-xl transition-colors shadow-sm"
            >
              <span>Siguiente: {WIZARD_STEPS[currentStep].title}</span>
              <ArrowRight size={18} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-8 rounded-xl transition-colors shadow-sm disabled:opacity-50"
            >
              {loading ? (
                'Enviando...'
              ) : (
                <>
                  <Send size={18} />
                  Enviar Solicitud
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

