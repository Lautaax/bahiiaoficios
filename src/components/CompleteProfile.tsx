import React, { useState, useEffect } from 'react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';
import {
  Upload,
  User,
  Briefcase,
  Phone,
  AlertCircle,
  Wrench,
  CheckCircle2,
  Wand2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Users
} from 'lucide-react';
import { ZONAS, PROFESSIONS } from '../constants';
import { getDescriptionTemplatesForRubro } from '../utils/rubroTemplates';

export const CompleteProfile: React.FC = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const roleParam = searchParams.get('role');
  const prefillRubro = searchParams.get('rubro') || '';
  const prefillZona = searchParams.get('zona') || '';
  const prefillTelefono = searchParams.get('telefono') || '';
  const inviterName = searchParams.get('inviter') || '';

  const [nombre, setNombre] = useState('');
  const [role, setRole] = useState<Role>(
    roleParam === 'profesional' || inviterName ? 'profesional' : 'cliente'
  );
  const [zona, setZona] = useState(prefillZona || 'Centro');
  const [rubrosSeleccionados, setRubrosSeleccionados] = useState<string[]>(() => {
    if (prefillRubro) {
      const exact = PROFESSIONS.find(p => p.name.toLowerCase() === prefillRubro.toLowerCase());
      return exact ? [exact.name] : [prefillRubro];
    }
    return [];
  });
  const [descripcion, setDescripcion] = useState('');
  const [telefono, setTelefono] = useState(prefillTelefono);
  const [haceUrgencias, setHaceUrgencias] = useState(false);
  const [matriculado, setMatriculado] = useState(false);
  const [garantiaActiva, setGarantiaActiva] = useState(searchParams.get('garantia') === 'true');
  const [showOptionalExtras, setShowOptionalExtras] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [dniFile, setDniFile] = useState<File | null>(null);
  const [dniPreview, setDniPreview] = useState<string | null>(null);
  const [jobPhotos, setJobPhotos] = useState<File[]>([]);
  const [jobPhotosPreviews, setJobPhotosPreviews] = useState<string[]>([]);
  const [preciosReferencia, setPreciosReferencia] = useState<{ servicio: string; precio: string }[]>([
    { servicio: '', precio: '' }
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const rubros = PROFESSIONS.map(p => p.name);
  const zonas = ZONAS;
  const smartTemplates = getDescriptionTemplatesForRubro(rubrosSeleccionados[0]);

  useEffect(() => {
    if (currentUser) {
      setNombre(prev => prev || currentUser.nombre || '');
      setImagePreview(prev => prev || currentUser.fotoUrl || null);
      if (!currentUser.isNewUser) {
        navigate(currentUser.rol === 'profesional' ? '/dashboard-profesional' : '/');
      }
    }
  }, [currentUser, navigate]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleDniChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setDniFile(file);
      setDniPreview(URL.createObjectURL(file));
    }
  };

  const handleJobPhotosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files) as File[];
      setJobPhotos([...jobPhotos, ...files]);
      const previews = files.map(file => URL.createObjectURL(file));
      setJobPhotosPreviews([...jobPhotosPreviews, ...previews]);
    }
  };

  const addPrecio = () => setPreciosReferencia([...preciosReferencia, { servicio: '', precio: '' }]);
  const updatePrecio = (index: number, field: 'servicio' | 'precio', value: string) => {
    const newPrecios = [...preciosReferencia];
    newPrecios[index][field] = value;
    setPreciosReferencia(newPrecios);
  };
  const removePrecio = (index: number) =>
    setPreciosReferencia(preciosReferencia.filter((_, i) => i !== index));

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentUser) return;

    if (!nombre.trim()) {
      setError('Ingresá tu nombre y apellido.');
      return;
    }

    const cleanPhone = telefono.replace(/\D/g, '');
    if (cleanPhone.length < 8 || cleanPhone.length > 15) {
      setError('Ingresá un número de WhatsApp válido (ej: 2914123456).');
      return;
    }

    if (role === 'profesional' && rubrosSeleccionados.length === 0) {
      setError('Elegí al menos un oficio o rubro para publicar tu perfil.');
      return;
    }

    setLoading(true);

    try {
      let fotoUrl =
        currentUser.fotoUrl ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(nombre.trim())}&background=4f46e5&color=fff&size=256`;
      let fotoDni = '';
      const fotosTrabajos: string[] = [];

      const needsCompression = Boolean(imageFile || dniFile || jobPhotos.length > 0);
      const imageCompression = needsCompression
        ? (await import('browser-image-compression')).default
        : null;

      if (imageFile && imageCompression) {
        try {
          const compressed = await imageCompression(imageFile, {
            maxSizeMB: 0.7,
            maxWidthOrHeight: 1280,
            fileType: 'image/webp'
          });
          const webpFile = new File([compressed], 'profile.webp', { type: 'image/webp' });
          const storageRef = ref(storage, `profile_images/${currentUser.uid}`);
          await uploadBytes(storageRef, webpFile);
          fotoUrl = await getDownloadURL(storageRef);
        } catch (err) {
          console.warn('No se pudo subir foto de perfil:', err);
        }
      }

      if (dniFile && imageCompression) {
        try {
          const compressed = await imageCompression(dniFile, {
            maxSizeMB: 0.8,
            maxWidthOrHeight: 1280,
            fileType: 'image/webp'
          });
          const webpFile = new File([compressed], 'dni.webp', { type: 'image/webp' });
          const storageRef = ref(storage, `dni_images/${currentUser.uid}`);
          await uploadBytes(storageRef, webpFile);
          fotoDni = await getDownloadURL(storageRef);
        } catch (err) {
          console.warn('No se pudo subir DNI inicial:', err);
        }
      }

      if (jobPhotos.length > 0 && imageCompression) {
        for (let i = 0; i < jobPhotos.length; i++) {
          try {
            const compressed = await imageCompression(jobPhotos[i], {
              maxSizeMB: 0.8,
              maxWidthOrHeight: 1280,
              fileType: 'image/webp'
            });
            const webpFile = new File([compressed], `job_${i}.webp`, { type: 'image/webp' });
            const storageRef = ref(storage, `job_images/${currentUser.uid}/${i}`);
            await uploadBytes(storageRef, webpFile);
            const url = await getDownloadURL(storageRef);
            fotosTrabajos.push(url);
          } catch (err) {
            console.error('Error uploading job photo', i);
          }
        }
      }

      const baseSlug = nombre
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      const slug = `${baseSlug || 'profesional'}-${currentUser.uid.substring(0, 4)}`;

      const userData: any = {
        uid: currentUser.uid,
        nombre: nombre.trim(),
        email: currentUser.email,
        telefono: cleanPhone,
        rol: role,
        ciudad: 'Bahía Blanca',
        zona,
        createdAt: serverTimestamp(),
        fotoUrl,
        slug,
        aceptoTerminos: true,
        aceptoDeslindeLegal: true,
        declaracionJuradaProfesional: role === 'profesional',
        isAdmin: currentUser.email === 'lautaroj.aguilera@gmail.com',
        ...(inviterName ? { invitadoPor: inviterName } : {})
      };

      if (role === 'profesional') {
        const defaultDesc =
          descripcion.trim() || getDescriptionTemplatesForRubro(rubrosSeleccionados[0])[0];
        userData.profesionalInfo = {
          rubro: rubrosSeleccionados[0],
          rubros: rubrosSeleccionados,
          descripcion: defaultDesc,
          isVip: false,
          isVerified: false,
          ...(fotoDni ? { fotoDni } : {}),
          ratingAvg: 0,
          reviewCount: 0,
          fotosTrabajos,
          fotosTrabajosDetalle: fotosTrabajos.map(url => ({ url, caption: '' })),
          telefono: cleanPhone,
          direccion: '',
          contactEmail: currentUser.email,
          cuit: '',
          haceFactura: false,
          tipoFactura: '',
          haceUrgencias,
          disponibilidadInmediata: true,
          matriculado,
          preciosReferencia: preciosReferencia.filter(p => p.servicio && p.precio),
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

      await setDoc(doc(db, 'usuarios', currentUser.uid), userData);
      window.location.href = role === 'profesional' ? '/dashboard-profesional?welcome=1' : '/';
    } catch (err: any) {
      console.error(err);
      setError('Error al guardar tu perfil. Intentá nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
        Cargando tu cuenta...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg w-full space-y-6 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800 mb-3">
            <Sparkles size={13} />
            <span>Último paso • Toma solo 15 segundos</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Activá tu Perfil
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {role === 'profesional'
              ? 'Elegí tu oficio y WhatsApp para empezar a recibir consultas en Bahía Blanca.'
              : 'Completá tu barrio y WhatsApp para pedir presupuestos.'}
          </p>
        </div>

        {inviterName && (
          <div className="bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-3.5 rounded-xl text-xs sm:text-sm text-sky-900 dark:text-sky-200 flex items-start gap-2.5">
            <Users size={18} className="text-sky-600 shrink-0 mt-0.5" />
            <span>
              <strong>{inviterName}</strong> te invitó a sumarte a su cuadrilla en Bahía Oficios.
            </span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3.5 rounded-xl flex items-center gap-2">
            <AlertCircle className="text-red-500 shrink-0" size={18} />
            <p className="text-red-700 dark:text-red-300 text-xs sm:text-sm font-medium">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Selector visual de Rol */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('profesional')}
              className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                role === 'profesional'
                  ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Wrench
                  size={18}
                  className={role === 'profesional' ? 'text-indigo-600' : 'text-slate-400'}
                />
                {role === 'profesional' && <CheckCircle2 size={16} className="text-indigo-600" />}
              </div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">Tengo un Oficio</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Ofrecer servicios gratis</div>
            </button>

            <button
              type="button"
              onClick={() => setRole('cliente')}
              className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                role === 'cliente'
                  ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <User
                  size={18}
                  className={role === 'cliente' ? 'text-indigo-600' : 'text-slate-400'}
                />
                {role === 'cliente' && <CheckCircle2 size={16} className="text-indigo-600" />}
              </div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">Busco un Oficio</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Pedir presupuestos</div>
            </button>
          </div>

          {/* Foto opcional compacta */}
          <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white dark:border-slate-700 shadow-sm">
                <img
                  src={
                    imagePreview ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(nombre || 'BO')}&background=4f46e5&color=fff`
                  }
                  alt="Foto de perfil"
                  className="w-full h-full object-cover"
                />
              </div>
              <label
                htmlFor="cp-file-upload"
                className="absolute -bottom-1 -right-1 bg-indigo-600 text-white p-1.5 rounded-full cursor-pointer hover:bg-indigo-700 shadow"
              >
                <Upload size={12} />
              </label>
              <input
                id="cp-file-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                Foto de perfil (opcional)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Usamos tu foto de Google o podés cambiarla ahora o después.
              </span>
            </div>
          </div>

          {/* Datos básicos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="nombre" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Nombre Completo *
              </label>
              <input
                id="nombre"
                type="text"
                required
                placeholder="Tu nombre y apellido"
                className="w-full px-3.5 py-3 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500"
                value={nombre}
                onChange={e => setNombre(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="telefono" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                WhatsApp *
              </label>
              <div className="relative">
                <Phone className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="telefono"
                  type="tel"
                  required
                  placeholder="Ej: 2914123456"
                  className="w-full pl-10 pr-3.5 py-3 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500"
                  value={telefono}
                  onChange={e => setTelefono(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="zona" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Zona en Bahía Blanca *
            </label>
            <select
              id="zona"
              className="w-full px-3.5 py-3 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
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

          {role === 'profesional' && (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Briefcase className="text-indigo-600 dark:text-indigo-400" size={18} />
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Tu Oficio</h3>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Elegí tus rubros (hasta 5) *
                </label>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  {rubros.map(r => {
                    const selected = rubrosSeleccionados.includes(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => toggleRubro(r)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                        }`}
                      >
                        {selected ? `✓ ${r}` : r}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Plantillas inteligentes */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="descripcion" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Presentación (opcional)
                  </label>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    <Wand2 size={12} />
                    Plantillas listas:
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {smartTemplates.map((tpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setDescripcion(tpl)}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 cursor-pointer"
                    >
                      ✨ Opción {idx + 1}
                    </button>
                  ))}
                </div>
                <textarea
                  id="descripcion"
                  rows={3}
                  className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-sm"
                  placeholder="Tocá una plantilla o describí tus trabajos..."
                  value={descripcion}
                  onChange={e => setDescripcion(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="flex items-center gap-2 p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-indigo-600 rounded"
                    checked={haceUrgencias}
                    onChange={e => setHaceUrgencias(e.target.checked)}
                  />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Urgencias 24hs</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-indigo-600 rounded"
                    checked={matriculado}
                    onChange={e => setMatriculado(e.target.checked)}
                  />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Matriculado</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-amber-600 rounded"
                    checked={garantiaActiva}
                    onChange={e => setGarantiaActiva(e.target.checked)}
                  />
                  <span className="text-xs font-bold text-amber-800 dark:text-amber-300">Garantía 30d</span>
                </label>
              </div>

              {/* Extras opcionales (DNI, precios, fotos) colapsados por defecto */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowOptionalExtras(!showOptionalExtras)}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {showOptionalExtras ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  {showOptionalExtras
                    ? 'Ocultar verificación y fotos (podés hacerlo luego)'
                    : 'Subir DNI, precios o fotos ahora (opcional — también podés hacerlo desde tu panel)'}
                </button>

                {showOptionalExtras && (
                  <div className="mt-4 space-y-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Foto de DNI para tilde Verificado (opcional)
                      </label>
                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-slate-300 dark:border-slate-600 border-dashed rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                        <Upload className="w-5 h-5 mb-1 text-slate-400" />
                        <span className="text-xs text-slate-500">Tocá para subir foto del DNI</span>
                        <input type="file" className="hidden" accept="image/*" onChange={handleDniChange} />
                      </label>
                      {dniPreview && (
                        <img
                          src={dniPreview}
                          alt="DNI"
                          className="mt-2 w-full h-32 object-cover rounded-lg border border-slate-200"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Precios de referencia (opcional)
                      </label>
                      <div className="space-y-2">
                        {preciosReferencia.map((p, index) => (
                          <div key={index} className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Ej: Visita técnica"
                              className="flex-1 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
                              value={p.servicio}
                              onChange={e => updatePrecio(index, 'servicio', e.target.value)}
                            />
                            <input
                              type="text"
                              placeholder="$15.000"
                              className="w-24 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-xs"
                              value={p.precio}
                              onChange={e => updatePrecio(index, 'precio', e.target.value)}
                            />
                            {preciosReferencia.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removePrecio(index)}
                                className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                              >
                                <AlertCircle size={16} />
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={addPrecio}
                          className="text-xs font-bold text-indigo-600 dark:text-indigo-400"
                        >
                          + Agregar otro precio
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Fotos de trabajos realizados (opcional)
                      </label>
                      <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-slate-300 dark:border-slate-600 border-dashed rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                        <Upload className="w-5 h-5 mb-1 text-slate-400" />
                        <span className="text-xs text-slate-500">Subir fotos de trabajos</span>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          multiple
                          onChange={handleJobPhotosChange}
                        />
                      </label>
                      {jobPhotosPreviews.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mt-2">
                          {jobPhotosPreviews.map((p, i) => (
                            <img
                              key={i}
                              src={p}
                              alt={`Trabajo ${i + 1}`}
                              className="aspect-square rounded-lg object-cover border border-slate-200"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl text-sm font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Sparkles size={17} />
            <span>
              {loading
                ? 'Guardando tu perfil...'
                : role === 'profesional'
                ? 'Activar mi Perfil Profesional Gratis'
                : 'Completar Registro'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};

