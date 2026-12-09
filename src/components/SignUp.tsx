import React, { useState, useEffect } from 'react';
import { createUserWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage, googleProvider } from '../firebase';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Role } from '../types';
import {
  Upload,
  User,
  Briefcase,
  AlertCircle,
  Scale,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Sparkles,
  Wrench,
  Clock,
  ArrowRight,
  Users,
  Wand2
} from 'lucide-react';
import { ZONAS, PROFESSIONS } from '../constants';
import { useAuth } from '../context/AuthContext';
import { getDescriptionTemplatesForRubro } from '../utils/rubroTemplates';

export interface SignUpProps {
  onSuccess?: (user: any, targetUrl: string) => void;
}

export const SignUp: React.FC<SignUpProps> = ({ onSuccess }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const rawRedirect = searchParams.get('redirect');
  const redirectUrl = rawRedirect || '/';
  const customMessage = searchParams.get('motivo');
  const roleParam = searchParams.get('role');
  const prefillNombre = searchParams.get('nombre') || '';
  const prefillRubro = searchParams.get('rubro') || '';
  const prefillZona = searchParams.get('zona') || '';
  const prefillTelefono = searchParams.get('telefono') || '';
  const inviterName = searchParams.get('inviter') || '';
  const refSource = searchParams.get('ref') || '';

  const { currentUser, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState(prefillNombre);
  const [nombreNegocio, setNombreNegocio] = useState('');
  const [telefono, setTelefono] = useState(prefillTelefono);
  const [role, setRole] = useState<Role>(
    roleParam === 'profesional' || refSource === 'cuadrilla' ? 'profesional' : 'cliente'
  );

  const getDashboardRoute = (userRole: string): string => {
    if (userRole === 'profesional') return '/dashboard-profesional?welcome=1';
    if (userRole === 'admin') return '/admin';
    return '/dashboard';
  };

  useEffect(() => {
    if (currentUser && !authLoading) {
      const target =
        rawRedirect && rawRedirect !== '/' ? rawRedirect : getDashboardRoute(currentUser.rol);
      navigate(target, { replace: true });
    }
  }, [currentUser, authLoading, rawRedirect, navigate]);

  const [zona, setZona] = useState(prefillZona || 'Centro');
  const [rubrosSeleccionados, setRubrosSeleccionados] = useState<string[]>(() => {
    if (prefillRubro) {
      const exact = PROFESSIONS.find(p => p.name.toLowerCase() === prefillRubro.toLowerCase());
      return exact ? [exact.name] : [prefillRubro];
    }
    return [];
  });
  const [descripcion, setDescripcion] = useState('');
  const [direccion, setDireccion] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [haceUrgencias, setHaceUrgencias] = useState(searchParams.get('urgencias') === 'true');
  const [disponibilidadInmediata] = useState(true);
  const [matriculado, setMatriculado] = useState(false);
  const [garantiaActiva, setGarantiaActiva] = useState(searchParams.get('garantia') === 'true');
  const [acceptAllLegal, setAcceptAllLegal] = useState(false);
  const [showLegalDetails, setShowLegalDetails] = useState(false);
  const [showExtraFields, setShowExtraFields] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  const [step, setStep] = useState(1);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const rubros = PROFESSIONS.map(p => p.name);
  const zonas = ZONAS;

  const smartTemplates = getDescriptionTemplatesForRubro(rubrosSeleccionados[0]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const toggleRubro = (r: string) => {
    if (rubrosSeleccionados.includes(r)) {
      setRubrosSeleccionados(rubrosSeleccionados.filter(item => item !== r));
    } else {
      if (rubrosSeleccionados.length < 5) {
        setRubrosSeleccionados([...rubrosSeleccionados, r]);
        setError('');
      } else {
        setError('Podés seleccionar hasta 5 rubros.');
      }
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPassword(val);
    let strength = 0;
    if (val.length >= 6) strength += 1;
    if (val.length >= 10) strength += 1;
    if (/[A-Z]/.test(val)) strength += 1;
    if (/[0-9]/.test(val)) strength += 1;
    if (/[^A-Za-z0-9]/.test(val)) strength += 1;
    setPasswordStrength(strength);
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const userDocRef = doc(db, 'usuarios', result.user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        const params = new URLSearchParams();
        params.set('role', role);
        if (zona) params.set('zona', zona);
        if (rubrosSeleccionados[0]) params.set('rubro', rubrosSeleccionados[0]);
        if (telefono) params.set('telefono', telefono);
        if (inviterName) params.set('inviter', inviterName);
        if (garantiaActiva) params.set('garantia', 'true');
        navigate(`/complete-profile?${params.toString()}`, { replace: true });
      } else {
        const userData = { uid: result.user.uid, ...userDoc.data() } as any;
        const target =
          rawRedirect && rawRedirect !== '/' ? rawRedirect : getDashboardRoute(userData.rol);
        if (onSuccess) onSuccess(userData, target);
        navigate(target, { replace: true });
      }
    } catch (err: any) {
      console.error(err);
      if (err?.code !== 'auth/popup-closed-by-user') {
        setError('No pudimos iniciar sesión con Google. Intentá nuevamente o usá tu email.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!nombre.trim() || !email.trim() || !password || !telefono.trim()) {
      setError('Completá tu nombre, WhatsApp, email y contraseña para continuar.');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const cleanPhone = telefono.replace(/\D/g, '');
    if (cleanPhone.length < 8 || cleanPhone.length > 15) {
      setError('Ingresá un número de WhatsApp válido (ej: 2914123456).');
      return;
    }

    if (!acceptAllLegal) {
      setError('Marcá la casilla de términos y condiciones para crear tu cuenta.');
      return;
    }

    if (role === 'profesional') {
      setStep(2);
    } else {
      handleSubmit(e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');

    if (!acceptAllLegal) {
      setError('Debés aceptar los Términos y Condiciones para finalizar el registro.');
      return;
    }

    if (role === 'profesional' && rubrosSeleccionados.length === 0) {
      setError('Elegí al menos un oficio o rubro para publicar tu perfil.');
      return;
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const { uid } = userCredential.user;

      let fotoUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(nombre.trim())}&background=4f46e5&color=fff&size=256`;

      // Foto opcional: si eligió una, comprimir y subir sin trabar el registro si falla
      if (imageFile) {
        try {
          const imageCompression = (await import('browser-image-compression')).default;
          const compressed = await imageCompression(imageFile, {
            maxSizeMB: 0.7,
            maxWidthOrHeight: 1024,
            fileType: 'image/webp'
          });
          const webpFile = new File([compressed], 'profile.webp', { type: 'image/webp' });
          const storageRef = ref(storage, `profile_images/${uid}`);
          await uploadBytes(storageRef, webpFile);
          fotoUrl = await getDownloadURL(storageRef);
        } catch (uploadError) {
          console.warn('No se pudo subir foto inicial, usando avatar por defecto:', uploadError);
        }
      }

      const baseSlug = nombre
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      const slug = `${baseSlug || 'profesional'}-${uid.substring(0, 4)}`;

      const cleanPhone = telefono.replace(/\D/g, '');
      const userData: any = {
        uid,
        nombre: nombre.trim(),
        nombreNegocio: nombreNegocio.trim() || null,
        email: email.trim(),
        telefono: cleanPhone,
        rol: role,
        ciudad: 'Bahía Blanca',
        zona: zona || 'Centro',
        slug,
        createdAt: serverTimestamp(),
        fotoUrl,
        aceptoTerminos: true,
        aceptoDeslindeLegal: true,
        declaracionJuradaProfesional: role === 'profesional',
        versionTerminos: '2026-03-v2',
        fechaAceptacionTerminos: serverTimestamp(),
        ...(inviterName ? { invitadoPor: inviterName } : {})
      };

      if (role === 'profesional') {
        const defaultDesc =
          descripcion.trim() ||
          getDescriptionTemplatesForRubro(rubrosSeleccionados[0])[0];

        userData.profesionalInfo = {
          rubro: rubrosSeleccionados[0],
          rubros: rubrosSeleccionados,
          descripcion: defaultDesc,
          isVip: false,
          isVerified: false,
          ratingAvg: 0,
          reviewCount: 0,
          fotosTrabajos: [],
          fotosTrabajosDetalle: [],
          telefono: cleanPhone,
          direccion: direccion.trim(),
          contactEmail: contactEmail.trim() || email.trim(),
          cuit: '',
          haceFactura: false,
          tipoFactura: '',
          haceUrgencias,
          disponibilidadInmediata,
          matriculado,
          nombreNegocio: nombreNegocio.trim() || null,
          preciosReferencia: [],
          badges: [],
          ...(garantiaActiva
            ? {
                garantiaVecinal: {
                  activa: true,
                  dias: 30,
                  condiciones: 'Garantía escrita de 30 días sobre mano de obra.'
                }
              }
            : {})
        };
      }

      await setDoc(doc(db, 'usuarios', uid), userData);

      const target =
        rawRedirect && rawRedirect !== '/' ? rawRedirect : getDashboardRoute(role);
      if (onSuccess) {
        onSuccess(userData, target);
      }
      navigate(target, { replace: true });
    } catch (err: any) {
      console.error(err);
      if (err.code === 'permission-denied') {
        setError('Error de permisos al guardar el perfil. Intentá nuevamente.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Ese email ya está registrado. Probá iniciar sesión o ingresar con Google.');
      } else {
        setError(err.message || 'Error al registrarse');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg w-full space-y-6 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-lg border border-slate-200/80 dark:border-slate-800">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold mb-3">
            <Clock size={13} />
            <span>Registro gratis en 30 segundos • 0% comisiones</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {role === 'profesional' ? 'Publicá tu Oficio Gratis' : 'Crear Cuenta Gratis'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {customMessage === 'solicitar_trabajo'
              ? 'Registrate gratis para solicitar un trabajo o pedir presupuestos'
              : role === 'profesional'
              ? 'Recibí consultas directas por WhatsApp de vecinos de Bahía Blanca'
              : 'Conectá con oficios verificados de Bahía Blanca'}
          </p>
        </div>

        {/* Banner de invitación de cuadrilla */}
        {inviterName && (
          <div className="bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3.5 rounded-xl text-xs sm:text-sm text-sky-900 dark:text-sky-200 flex items-start gap-2.5">
            <Users size={18} className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div className="leading-snug">
              <strong className="block font-bold mb-0.5">
                ¡{inviterName} te invitó a sumarte a su cuadrilla!
              </strong>
              Creá tu perfil gratis en 1 minuto para vincularse en Bahía Oficios y recibir trabajos juntos.
            </div>
          </div>
        )}

        {customMessage === 'solicitar_trabajo' && (
          <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-3.5 rounded-xl text-xs sm:text-sm text-indigo-800 dark:text-indigo-200 flex items-start gap-2.5">
            <Briefcase size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="leading-snug">
              <strong className="block font-bold mb-0.5">Registrate gratis para solicitar un trabajo</strong>
              Publicá tu pedido sin costo y recibí propuestas directas de profesionales verificados.
            </div>
          </div>
        )}

        {/* Selector visual de tipo de cuenta */}
        {step === 1 && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('profesional')}
              className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                role === 'profesional'
                  ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 bg-white dark:bg-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div
                  className={`p-2 rounded-lg ${
                    role === 'profesional'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Wrench size={16} />
                </div>
                {role === 'profesional' && (
                  <CheckCircle2 size={18} className="text-indigo-600 dark:text-indigo-400" />
                )}
              </div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">Tengo un Oficio</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                Quiero ofrecer mis servicios gratis
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole('cliente')}
              className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                role === 'cliente'
                  ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 bg-white dark:bg-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div
                  className={`p-2 rounded-lg ${
                    role === 'cliente'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <User size={16} />
                </div>
                {role === 'cliente' && (
                  <CheckCircle2 size={18} className="text-indigo-600 dark:text-indigo-400" />
                )}
              </div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">Busco un Oficio</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                Quiero pedir presupuestos
              </div>
            </button>
          </div>
        )}

        {/* Botón rápido de Google (solo en paso 1) */}
        {step === 1 && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignUp}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-3.5 border border-slate-300 dark:border-slate-700 shadow-xs text-sm font-bold rounded-xl text-slate-800 dark:text-white bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <span>Continuar con Google (más rápido)</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
              <span className="flex-shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                o registrate con tu email
              </span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
            </div>
          </div>
        )}

        {/* Barra de progreso */}
        {role === 'profesional' && (
          <div className="relative">
            <div className="flex mb-1.5 items-center justify-between text-xs font-bold">
              <span className="text-indigo-600 dark:text-indigo-400">
                Paso {step} de 2: {step === 1 ? 'Tus datos básicos' : 'Tu oficio y presentación'}
              </span>
              <span className="text-slate-400">{step === 1 ? '50%' : '100%'}</span>
            </div>
            <div className="overflow-hidden h-1.5 rounded-full bg-indigo-100 dark:bg-slate-800">
              <div
                style={{ width: step === 1 ? '50%' : '100%' }}
                className="h-full bg-indigo-600 transition-all duration-300 rounded-full"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3.5 rounded-xl flex items-start gap-2">
            <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={18} />
            <p className="text-red-700 dark:text-red-300 text-xs sm:text-sm font-medium">{error}</p>
          </div>
        )}

        <form className="space-y-5" onSubmit={step === 1 ? handleNextStep : handleSubmit}>
          {step === 1 ? (
            <div className="space-y-4">
              {/* Foto opcional compacta */}
              <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                <div className="relative shrink-0">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white dark:border-slate-700 shadow-sm">
                    <img
                      src={
                        imagePreview ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(nombre || 'BO')}&background=4f46e5&color=fff`
                      }
                      alt="Vista previa"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label
                    htmlFor="file-upload"
                    className="absolute -bottom-1 -right-1 bg-indigo-600 text-white p-1.5 rounded-full cursor-pointer hover:bg-indigo-700 shadow-md"
                    title="Subir foto"
                  >
                    <Upload size={12} />
                  </label>
                  <input
                    id="file-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </div>
                <div className="min-w-0">
                  <label
                    htmlFor="file-upload"
                    className="text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer hover:text-indigo-600"
                  >
                    Foto de perfil (opcional)
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    Podés subirla ahora o después desde tu panel. Los perfiles con foto reciben 3x más contactos.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="nombre" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Nombre y Apellido *
                  </label>
                  <input
                    id="nombre"
                    name="nombre"
                    type="text"
                    required
                    placeholder="Ej: Juan Pérez"
                    className="w-full px-3.5 py-3 border border-slate-200 dark:border-slate-700 placeholder-slate-400 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-slate-50 dark:bg-slate-800"
                    value={nombre}
                    onChange={e => setNombre(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="telefono" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    WhatsApp *
                  </label>
                  <input
                    id="telefono"
                    name="telefono"
                    type="tel"
                    required
                    placeholder="Ej: 2914123456"
                    className="w-full px-3.5 py-3 border border-slate-200 dark:border-slate-700 placeholder-slate-400 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-slate-50 dark:bg-slate-800"
                    value={telefono}
                    onChange={e => setTelefono(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="zona" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Barrio / Zona en Bahía Blanca *
                </label>
                <select
                  id="zona"
                  className="w-full px-3.5 py-3 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  value={zona}
                  onChange={e => setZona(e.target.value)}
                >
                  {zonas.map(z => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="email" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email *
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    placeholder="tu@email.com"
                    className="w-full px-3.5 py-3 border border-slate-200 dark:border-slate-700 placeholder-slate-400 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-slate-50 dark:bg-slate-800"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Contraseña *
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-3.5 py-3 border border-slate-200 dark:border-slate-700 placeholder-slate-400 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-slate-50 dark:bg-slate-800"
                    value={password}
                    onChange={handlePasswordChange}
                  />
                  {password && (
                    <div className="mt-1.5 flex gap-1 h-1">
                      {[1, 2, 3, 4, 5].map(i => (
                        <div
                          key={i}
                          className={`flex-1 rounded-full transition-all ${
                            i <= passwordStrength
                              ? passwordStrength <= 2
                                ? 'bg-red-400'
                                : passwordStrength <= 4
                                ? 'bg-amber-400'
                                : 'bg-emerald-500'
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-indigo-100 dark:bg-indigo-950 p-2 rounded-lg">
                    <Briefcase className="text-indigo-600 dark:text-indigo-400" size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Elegí tu Oficio
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Podés sumar foto, DNI y trabajos después desde tu panel
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1.5 rounded-lg"
                >
                  ← Volver
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  ¿Qué oficios hacés? (Elegí hasta 5) *
                </label>
                <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto p-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  {rubros.map(r => {
                    const selected = rubrosSeleccionados.includes(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => toggleRubro(r)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {selected ? `✓ ${r}` : r}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Plantillas inteligentes de descripción con 1 toque */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="descripcion"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Presentación rápida (opcional)
                  </label>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    <Wand2 size={12} />
                    Tocá una plantilla lista:
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-2">
                  {smartTemplates.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setDescripcion(tpl)}
                      className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors cursor-pointer"
                    >
                      ✨ Opción {idx + 1}
                    </button>
                  ))}
                </div>

                <textarea
                  id="descripcion"
                  rows={3}
                  className="block w-full px-3.5 py-3 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  placeholder="Tocá una opción arriba o escribí brevemente qué trabajos realizás..."
                  value={descripcion}
                  onChange={e => setDescripcion(e.target.value)}
                />
              </div>

              {/* Toggles rápidos de alto valor */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="flex items-center gap-2.5 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-indigo-600 rounded"
                    checked={haceUrgencias}
                    onChange={e => setHaceUrgencias(e.target.checked)}
                  />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Urgencias 24hs</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-indigo-600 rounded"
                    checked={matriculado}
                    onChange={e => setMatriculado(e.target.checked)}
                  />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Matriculado</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-amber-600 rounded"
                    checked={garantiaActiva}
                    onChange={e => setGarantiaActiva(e.target.checked)}
                  />
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300">Garantía 30d</span>
                </label>
              </div>

              {/* Campos opcionales colapsables */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowExtraFields(!showExtraFields)}
                  className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
                >
                  {showExtraFields ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  {showExtraFields ? 'Ocultar datos opcionales' : 'Agregar nombre de fantasía o dirección (opcional)'}
                </button>
                {showExtraFields && (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Nombre comercial (opcional)"
                      className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-sm"
                      value={nombreNegocio}
                      onChange={e => setNombreNegocio(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Dirección aproximada (opcional)"
                      className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-sm"
                      value={direccion}
                      onChange={e => setDireccion(e.target.value)}
                    />
                    <input
                      type="email"
                      placeholder={`Email público (${email || 'opcional'})`}
                      className="sm:col-span-2 w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-sm"
                      value={contactEmail}
                      onChange={e => setContactEmail(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bloque legal unificado en 1 sola casilla */}
          <div className="space-y-3 pt-1">
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-start gap-2.5">
                <input
                  id="acceptAllLegal"
                  type="checkbox"
                  required
                  className="mt-0.5 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-600 rounded shrink-0 cursor-pointer"
                  checked={acceptAllLegal}
                  onChange={e => setAcceptAllLegal(e.target.checked)}
                />
                <label
                  htmlFor="acceptAllLegal"
                  className="text-xs text-slate-700 dark:text-slate-300 leading-snug cursor-pointer select-none"
                >
                  Acepto los{' '}
                  <Link
                    to="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                  >
                    Términos
                  </Link>
                  , la{' '}
                  <Link
                    to="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                  >
                    Privacidad
                  </Link>{' '}
                  y el deslinde legal de Bahía Oficios como directorio gratuito de contacto directo.
                </label>
              </div>

              <div className="mt-2 pl-6">
                <button
                  type="button"
                  onClick={() => setShowLegalDetails(!showLegalDetails)}
                  className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-600 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Scale size={12} />
                  {showLegalDetails ? 'Ocultar resumen legal' : 'Ver resumen legal'}
                  {showLegalDetails ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              </div>

              {showLegalDetails && (
                <div className="mt-2.5 p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
                  <div className="flex items-start gap-1.5 text-amber-700 dark:text-amber-400 font-bold">
                    <ShieldAlert size={13} className="shrink-0 mt-0.5" />
                    <span>Resumen de Exención de Responsabilidad (Bahía Blanca):</span>
                  </div>
                  <p>
                    <strong>1. Directorio pasivo:</strong> Bahía Oficios conecta vecinos y trabajadores sin cobrar comisiones ni intervenir en pagos o trabajos.
                  </p>
                  <p>
                    <strong>2. Responsabilidad exclusiva:</strong> Cada profesional responde por sus presupuestos, matrículas y trabajos realizados.
                  </p>
                  <p>
                    <strong>3. Jurisdicción:</strong> Tribunales Ordinarios de Bahía Blanca.
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-extrabold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              {loading ? (
                'Creando tu perfil...'
              ) : step === 1 && role === 'profesional' ? (
                <>
                  <span>Siguiente: Elegir mi Oficio</span>
                  <ArrowRight size={17} />
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  <span>{role === 'profesional' ? 'Publicar mi Perfil Gratis' : 'Crear Cuenta Gratis'}</span>
                </>
              )}
            </button>
          </div>

          <div className="text-center pt-1">
            <Link
              to={
                redirectUrl !== '/'
                  ? `/login?redirect=${encodeURIComponent(redirectUrl)}${
                      customMessage ? `&motivo=${encodeURIComponent(customMessage)}` : ''
                    }`
                  : '/login'
              }
              className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
            >
              ¿Ya tenés cuenta? Iniciá sesión
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

