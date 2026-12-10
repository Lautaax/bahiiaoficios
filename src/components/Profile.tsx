import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { db, storage } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { User as UserType, Role } from '../types';
import { Camera, Save, AlertCircle, Upload, UserCog, FileText, Phone, MapPin, Mail, CheckCircle, AlertTriangle, RefreshCw, User, Briefcase, Trash2, Image as IconImage, ShieldCheck, Star, LayoutDashboard, CreditCard, BadgeCheck, Sun, Moon, Settings, Heart, FolderOpen, MessageSquare, ExternalLink, Sparkles, Award, Users } from 'lucide-react';
import { VipButton } from './VipButton';
import { useSearchParams, Link } from 'react-router-dom';
import { PROFESSIONS, ZONAS } from '../constants';
import { motion } from 'motion/react';
import { UserFavoritesSection } from './UserFavoritesSection';
import { MisPresupuestos } from './MisPresupuestos';
import { CuadrillaManager } from './CuadrillaManager';
import { GarantiaVecinalBadge } from './GarantiaVecinalBadge';
import { getDescriptionTemplatesForRubro } from '../utils/rubroTemplates';
import { safeLocalStorage } from '../utils/storage';

export type ProfileSection = 'datos' | 'presupuestos' | 'chats' | 'presupuestar' | 'favoritos' | 'profesional' | 'cuadrilla' | 'portafolio' | 'precios' | 'verificacion' | 'preferencias';

interface ProfileProps {
  initialSection?: ProfileSection;
}

export const Profile: React.FC<ProfileProps> = ({ initialSection }) => {
  const { currentUser } = useAuth();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [searchParams] = useSearchParams();
  const [activeSection, setActiveSection] = useState<ProfileSection>(initialSection || 'datos');

  useEffect(() => {
    const tabParam = searchParams.get('tab') || searchParams.get('section');
    if (tabParam && ['datos', 'presupuestos', 'chats', 'presupuestar', 'favoritos', 'profesional', 'cuadrilla', 'portafolio', 'precios', 'verificacion', 'preferencias'].includes(tabParam)) {
      setActiveSection(tabParam as ProfileSection);
    }
  }, [searchParams]);

  const [formData, setFormData] = useState({
    nombre: '',
    nombreNegocio: '',
    zona: '',
    fotoUrl: '',
    rubro: '',
    rubros: [] as string[],
    descripcion: '',
    rol: 'cliente' as Role,
    telefono: '',
    direccion: '',
    contactEmail: '',
    fotoDni: '',
    fotoMatricula: '',
    cuit: '',
    haceFactura: false,
    tipoFactura: '' as 'A' | 'C' | '',
    haceUrgencias: false,
    disponibilidadInmediata: false,
    matriculado: false,
    diasDisponibilidad: [1, 2, 3, 4, 5] as number[], // Default Mon-Fri
    preciosReferencia: [] as { servicio: string; precio: string }[],
    badges: [] as string[],
    fotoPortada: '',
    garantiaVecinal: {
      activa: false,
      dias: 30 as 30 | 60 | 90,
      condiciones: ''
    }
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const [dniFile, setDniFile] = useState<File | null>(null);
  const [dniPreview, setDniPreview] = useState<string | null>(null);
  const [dniUploadStatus, setDniUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [dniUploadProgress, setDniUploadProgress] = useState(0);
  
  const [matriculaFile, setMatriculaFile] = useState<File | null>(null);
  const [matriculaPreview, setMatriculaPreview] = useState<string | null>(null);
  const [matriculaUploadStatus, setMatriculaUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [matriculaUploadProgress, setMatriculaUploadProgress] = useState(0);

  // Works Images State
  const [existingWorkImages, setExistingWorkImages] = useState<{ url: string; descripcion: string }[]>([]);
  const [newWorkFiles, setNewWorkFiles] = useState<{ file: File; descripcion: string }[]>([]);
  const [newWorkPreviews, setNewWorkPreviews] = useState<string[]>([]);
  const [uploadingWorks, setUploadingWorks] = useState(false);
  const [worksUploadProgress, setWorksUploadProgress] = useState<{ [key: number]: number }>({});
  const [isDragging, setIsDragging] = useState(false);

  // Load draft from safeLocalStorage on mount
  useEffect(() => {
    if (currentUser) {
      try {
        const savedDraft = safeLocalStorage.getItem(`profile_draft_${currentUser.uid}`);
        if (savedDraft) {
          const draft = JSON.parse(savedDraft);
          // Only apply draft if it exists and looks valid
          if (draft && typeof draft === 'object') {
            setFormData(prev => ({ ...prev, ...draft }));
          }
        }
      } catch (e) {
        console.error("Error loading profile draft:", e);
      }
    }
  }, [currentUser?.uid]);

  // Save draft to safeLocalStorage whenever formData changes
  useEffect(() => {
    if (currentUser && formData.nombre) { // Only save if at least name is present to avoid saving empty states
      try {
        safeLocalStorage.setItem(`profile_draft_${currentUser.uid}`, JSON.stringify(formData));
      } catch (e) {
        // ignore
      }
    }
  }, [formData, currentUser?.uid]);

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  useEffect(() => {
    const status = searchParams.get('status');
    if (status === 'success') {
      setSuccess(true);
    } else if (status === 'failure') {
      setError('El pago no se pudo completar. Por favor, intenta nuevamente.');
    } else if (status === 'pending') {
      setError('El pago está pendiente de confirmación.');
    }
  }, [searchParams]);

  useEffect(() => {
    if (currentUser) {
      setFormData({
        nombre: currentUser.nombre || '',
        zona: currentUser.zona || '',
        fotoUrl: currentUser.fotoUrl || '',
        rubro: currentUser.profesionalInfo?.rubro || 'Electricista',
        rubros: currentUser.profesionalInfo?.rubros || (currentUser.profesionalInfo?.rubro ? [currentUser.profesionalInfo.rubro] : []),
        descripcion: currentUser.profesionalInfo?.descripcion || '',
        rol: currentUser.rol || 'cliente',
        telefono: currentUser.profesionalInfo?.telefono || '',
        direccion: currentUser.profesionalInfo?.direccion || '',
        contactEmail: currentUser.profesionalInfo?.contactEmail || currentUser.email || '',
        fotoDni: currentUser.profesionalInfo?.fotoDni || '',
        fotoMatricula: currentUser.profesionalInfo?.fotoMatricula || '',
        cuit: currentUser.profesionalInfo?.cuit || '',
        haceFactura: currentUser.profesionalInfo?.haceFactura || false,
        tipoFactura: currentUser.profesionalInfo?.tipoFactura || '',
        haceUrgencias: currentUser.profesionalInfo?.haceUrgencias || false,
        disponibilidadInmediata: currentUser.profesionalInfo?.disponibilidadInmediata || false,
        matriculado: currentUser.profesionalInfo?.matriculado || false,
        diasDisponibilidad: currentUser.profesionalInfo?.diasDisponibilidad || [1, 2, 3, 4, 5],
        nombreNegocio: currentUser.profesionalInfo?.nombreNegocio || currentUser.nombreNegocio || '',
        preciosReferencia: currentUser.profesionalInfo?.preciosReferencia || [],
        badges: currentUser.profesionalInfo?.badges || [],
        fotoPortada: currentUser.profesionalInfo?.fotoPortada || '',
        garantiaVecinal: {
          activa: currentUser.profesionalInfo?.garantiaVecinal?.activa || false,
          dias: (currentUser.profesionalInfo?.garantiaVecinal?.dias || 30) as 30 | 60 | 90,
          condiciones: currentUser.profesionalInfo?.garantiaVecinal?.condiciones || ''
        }
      });
      setImagePreview(currentUser.fotoUrl || null);
      setDniPreview(currentUser.profesionalInfo?.fotoDni || null);
      if (currentUser.profesionalInfo?.fotoDni) {
        setDniUploadStatus('success');
      }
      
      setMatriculaPreview(currentUser.profesionalInfo?.fotoMatricula || null);
      if (currentUser.profesionalInfo?.fotoMatricula) {
        setMatriculaUploadStatus('success');
      }
      
      const existing = currentUser.profesionalInfo?.fotosTrabajosDetalle || 
                       (currentUser.profesionalInfo?.fotosTrabajos || []).map(url => ({ url, descripcion: '' }));
      setExistingWorkImages(existing);
    }
  }, [currentUser]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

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

  const handleMatriculaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setMatriculaFile(file);
      setMatriculaPreview(URL.createObjectURL(file));
    }
  };

  const handleWorkImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files) as File[];
      processWorkFiles(files);
    }
  };

  const processWorkFiles = (files: File[]) => {
    const totalCurrent = existingWorkImages.length + newWorkFiles.length;
    const remaining = 20 - totalCurrent;
    
    if (remaining <= 0) {
      setError('Has alcanzado el límite máximo de 20 fotos para tu portafolio.');
      return;
    }

    const filesToAdd = files.slice(0, remaining);
    const newEntries = filesToAdd.map(file => ({ file, descripcion: '' }));
    setNewWorkFiles(prev => [...prev, ...newEntries]);
    
    const newPreviews = filesToAdd.map(file => URL.createObjectURL(file));
    setNewWorkPreviews(prev => [...prev, ...newPreviews]);

    if (files.length > remaining) {
      setError(`Solo se agregaron ${remaining} fotos. El límite es de 20.`);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      const files = Array.from(e.dataTransfer.files) as File[];
      const imageFiles = files.filter(f => f.type.startsWith('image/'));
      processWorkFiles(imageFiles);
    }
  };

  const removeExistingWorkImage = (index: number) => {
    setExistingWorkImages(prev => prev.filter((_, i) => i !== index));
  };

  const removeNewWorkImage = (index: number) => {
    setNewWorkFiles(prev => prev.filter((_, i) => i !== index));
    setNewWorkPreviews(prev => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const addPriceReference = () => {
    setFormData(prev => ({
      ...prev,
      preciosReferencia: [...prev.preciosReferencia, { servicio: '', precio: '' }]
    }));
  };

  const removePriceReference = (index: number) => {
    setFormData(prev => ({
      ...prev,
      preciosReferencia: prev.preciosReferencia.filter((_, i) => i !== index)
    }));
  };

  const updatePriceReference = (index: number, field: 'servicio' | 'precio', value: string) => {
    const updated = [...formData.preciosReferencia];
    updated[index] = { ...updated[index], [field]: value };
    setFormData(prev => ({ ...prev, preciosReferencia: updated }));
  };

  const updateExistingWorkDescription = (index: number, descripcion: string) => {
    const updated = [...existingWorkImages];
    updated[index] = { ...updated[index], descripcion };
    setExistingWorkImages(updated);
  };

  const updateNewWorkDescription = (index: number, descripcion: string) => {
    const updated = [...newWorkFiles];
    updated[index] = { ...updated[index], descripcion };
    setNewWorkFiles(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    if (!currentUser) return;

    try {
      const userRef = doc(db, 'usuarios', currentUser.uid);
      
      let newFotoUrl = formData.fotoUrl;
      let newFotoDni = formData.fotoDni;
      let newFotoMatricula = formData.fotoMatricula;
      let finalWorkImages = [...existingWorkImages];

      if (imageFile) {
        try {
          const imageCompression = (await import('browser-image-compression')).default;
          const compressed = await imageCompression(imageFile, { maxSizeMB: 0.8, maxWidthOrHeight: 1280, fileType: 'image/webp' });
          const webpFile = new File([compressed], 'profile.webp', { type: 'image/webp' });
          const storageRef = ref(storage, `profile_images/${currentUser.uid}`);
          await uploadBytes(storageRef, webpFile);
          newFotoUrl = await getDownloadURL(storageRef);
        } catch (uploadError) {
          setError('Error al subir la imagen de perfil.');
          setLoading(false);
          return;
        }
      }

      if (dniFile) {
        setDniUploadStatus('uploading');
        setDniUploadProgress(0);
        try {
          const imageCompression = (await import('browser-image-compression')).default;
          const compressedFile = await imageCompression(dniFile, { maxSizeMB: 1, maxWidthOrHeight: 1920, fileType: 'image/webp' });
          const webpFile = new File([compressedFile], 'dni.webp', { type: 'image/webp' });
          const storageRef = ref(storage, `dni_images/${currentUser.uid}`);
          const uploadTask = uploadBytesResumable(storageRef, webpFile);
          newFotoDni = await new Promise<string>((resolve, reject) => {
            uploadTask.on('state_changed', 
              (snap) => setDniUploadProgress((snap.bytesTransferred / snap.totalBytes) * 100),
              (err) => reject(err),
              async () => resolve(await getDownloadURL(uploadTask.snapshot.ref))
            );
          });
          setDniUploadStatus('success');
        } catch (err) {
          setDniUploadStatus('error');
          setError('Error al subir el DNI.');
          setLoading(false);
          return;
        }
      }

      if (matriculaFile) {
        setMatriculaUploadStatus('uploading');
        setMatriculaUploadProgress(0);
        try {
          const imageCompression = (await import('browser-image-compression')).default;
          const compressedFile = await imageCompression(matriculaFile, { maxSizeMB: 1, maxWidthOrHeight: 1920, fileType: 'image/webp' });
          const webpFile = new File([compressedFile], 'matricula.webp', { type: 'image/webp' });
          const storageRef = ref(storage, `matricula_images/${currentUser.uid}`);
          const uploadTask = uploadBytesResumable(storageRef, webpFile);
          newFotoMatricula = await new Promise<string>((resolve, reject) => {
            uploadTask.on('state_changed', 
              (snap) => setMatriculaUploadProgress((snap.bytesTransferred / snap.totalBytes) * 100),
              (err) => reject(err),
              async () => resolve(await getDownloadURL(uploadTask.snapshot.ref))
            );
          });
          setMatriculaUploadStatus('success');
        } catch (err) {
          setMatriculaUploadStatus('error');
          setError('Error al subir la matrícula.');
          setLoading(false);
          return;
        }
      }

      if (newWorkFiles.length > 0) {
        setUploadingWorks(true);
        try {
          const imageCompression = (await import('browser-image-compression')).default;
          const uploadPromises = newWorkFiles.map(async (item, index) => {
            const compressed = await imageCompression(item.file, { maxSizeMB: 0.8, maxWidthOrHeight: 1280, fileType: 'image/webp' });
            const webpFile = new File([compressed], `${Date.now()}_${index}.webp`, { type: 'image/webp' });
            const storageRef = ref(storage, `work_images/${currentUser.uid}/${webpFile.name}`);
            const uploadTask = uploadBytesResumable(storageRef, webpFile);
            const url = await new Promise<string>((resolve, reject) => {
              uploadTask.on('state_changed',
                (snap) => setWorksUploadProgress(prev => ({ ...prev, [index]: (snap.bytesTransferred / snap.totalBytes) * 100 })),
                (err) => reject(err),
                async () => resolve(await getDownloadURL(uploadTask.snapshot.ref))
              );
            });
            return { url, descripcion: item.descripcion };
          });
          const results = await Promise.all(uploadPromises);
          finalWorkImages = [...finalWorkImages, ...results];
        } catch (err) {
          setError('Error al subir imágenes del portafolio.');
        } finally {
          setUploadingWorks(false);
        }
      }

      const updateData: any = {
        nombre: formData.nombre,
        nombreNegocio: formData.nombreNegocio || null,
        zona: formData.zona,
        fotoUrl: newFotoUrl,
        rol: formData.rol,
        isAdmin: currentUser.email === 'lautaroj.aguilera@gmail.com'
      };

      if (formData.rol === 'profesional') {
        updateData.profesionalInfo = {
          ...(currentUser.profesionalInfo || {}),
          rubro: formData.rubros[0] || formData.rubro,
          rubros: formData.rubros,
          descripcion: formData.descripcion,
          fotosTrabajos: finalWorkImages.map(img => img.url),
          fotosTrabajosDetalle: finalWorkImages,
          fotoPortada: formData.fotoPortada,
          telefono: formData.telefono,
          direccion: formData.direccion,
          contactEmail: formData.contactEmail,
          fotoDni: newFotoDni,
          fotoMatricula: newFotoMatricula,
          cuit: formData.cuit,
          haceFactura: formData.haceFactura,
          tipoFactura: formData.haceFactura ? formData.tipoFactura : null,
          haceUrgencias: formData.haceUrgencias,
          disponibilidadInmediata: formData.disponibilidadInmediata,
          matriculado: formData.matriculado,
          diasDisponibilidad: formData.diasDisponibilidad,
          nombreNegocio: formData.nombreNegocio || null,
          preciosReferencia: formData.preciosReferencia,
          badges: formData.badges,
          garantiaVecinal: formData.garantiaVecinal
        };
      }

      await updateDoc(userRef, updateData);
      
      // Clear draft on successful save
      safeLocalStorage.removeItem(`profile_draft_${currentUser.uid}`);
      
      setNewWorkFiles([]);
      setNewWorkPreviews([]);
      setExistingWorkImages(finalWorkImages);
      setSuccess(true);
    } catch (err) {
      setError('Error al actualizar el perfil.');
    } finally {
      setLoading(false);
    }
  };

  const calculateCompleteness = () => {
    let score = 0;
    let total = 5;
    if (formData.nombre) score++;
    if (formData.zona) score++;
    if (formData.fotoUrl) score++;
    if (formData.telefono) score++;
    
    if (formData.rol === 'profesional') {
      total += 4;
      if (formData.rubros.length > 0) score++;
      if (formData.descripcion) score++;
      if (existingWorkImages.length > 0) score++;
      if (formData.fotoDni) score++;
    } else {
      score++; // Placeholder for client-only fields if any
    }
    
    return Math.round((score / total) * 100);
  };

  const completeness = calculateCompleteness();

  const sections = [
    { id: 'datos', label: 'Datos Básicos', icon: User },
    { id: 'presupuestos', label: 'Mis Presupuestos', icon: FolderOpen },
    { id: 'chats', label: 'Mis Chats & Consultas', icon: MessageSquare },
    { id: 'presupuestar', label: 'Presupuestar Online', icon: FileText },
    { id: 'favoritos', label: 'Mis Favoritos', icon: Heart },
    { id: 'profesional', label: 'Info Profesional', icon: Briefcase, hide: formData.rol !== 'profesional' },
    { id: 'cuadrilla', label: 'Mi Cuadrilla', icon: Users, hide: formData.rol !== 'profesional' },
    { id: 'portafolio', label: 'Portafolio', icon: IconImage, hide: formData.rol !== 'profesional' },
    { id: 'precios', label: 'Precios', icon: CreditCard, hide: formData.rol !== 'profesional' },
    { id: 'verificacion', label: 'Verificación', icon: BadgeCheck, hide: formData.rol !== 'profesional' },
    { id: 'preferencias', label: 'Preferencias', icon: Settings },
  ];

  if (!currentUser) return <div className="p-8 text-center">Cargando...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Profile Header */}
      <div className="relative mb-6 rounded-2xl overflow-hidden bg-slate-900 h-32 sm:h-48 border border-slate-800 shadow-sm">
        <div className="absolute inset-0 bg-slate-900"></div>
        <div className="absolute inset-0 flex items-end p-6 sm:p-8">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="relative">
              <img 
                src={imagePreview || `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.nombre)}&background=random`} 
                className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white dark:border-gray-800 shadow-xl" 
              />
              <label htmlFor="profile-upload-header" className="absolute -bottom-2 -right-2 bg-white dark:bg-gray-800 text-indigo-600 p-2 rounded-xl cursor-pointer shadow-lg hover:scale-110 transition-transform">
                <Camera size={16} />
              </label>
              <input id="profile-upload-header" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </div>
            <div className="text-white">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{formData.nombre || 'Tu Perfil'}</h1>
              <p className="text-slate-300 text-sm sm:text-base font-medium">
                {formData.rol === 'profesional' ? (formData.rubros[0] || 'Profesional') : 'Cliente / Vecino'} • {formData.zona || 'Bahía Blanca'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Acceso Rápido del Usuario */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <button
          type="button"
          onClick={() => setActiveSection('presupuestos')}
          className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
            activeSection === 'presupuestos'
              ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20'
              : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 hover:border-blue-300 text-slate-700 dark:text-slate-200'
          }`}
        >
          <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 shrink-0">
            <FolderOpen size={18} />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-bold truncate">Mis Presupuestos</span>
            <span className="block text-[10px] text-slate-400 truncate">Historial & PDFs</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('chats')}
          className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
            activeSection === 'chats'
              ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20'
              : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 hover:border-indigo-300 text-slate-700 dark:text-slate-200'
          }`}
        >
          <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 shrink-0">
            <MessageSquare size={18} />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-bold truncate">Mis Chats</span>
            <span className="block text-[10px] text-slate-400 truncate">Consultas activas</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('presupuestar')}
          className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
            activeSection === 'presupuestar'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
              : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 hover:border-emerald-300 text-slate-700 dark:text-slate-200'
          }`}
        >
          <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 shrink-0">
            <FileText size={18} />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-bold truncate">Presupuestar</span>
            <span className="block text-[10px] text-slate-400 truncate">Cómputo online</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('favoritos')}
          className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
            activeSection === 'favoritos'
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20'
              : 'bg-white dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 hover:border-rose-300 text-slate-700 dark:text-slate-200'
          }`}
        >
          <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 shrink-0">
            <Heart size={18} />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-bold truncate">Mis Favoritos</span>
            <span className="block text-[10px] text-slate-400 truncate">Profesionales</span>
          </div>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Menu */}
        <div className="w-full lg:w-64 flex-shrink-0">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden lg:sticky lg:top-24">
            <div className="hidden lg:block p-4 border-b border-gray-100 dark:border-gray-700">
              <h3 className="font-bold text-gray-900 dark:text-white mb-3">Configuración</h3>
              <div className="bg-indigo-50 dark:bg-indigo-900/20 p-3 rounded-xl border border-indigo-100 dark:border-indigo-800">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Perfil Completo</span>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">{completeness}%</span>
                </div>
                <div className="w-full bg-indigo-200 dark:bg-indigo-900/40 rounded-full h-1.5">
                  <div 
                    className="bg-indigo-600 h-1.5 rounded-full transition-all duration-1000" 
                    style={{ width: `${completeness}%` }}
                  ></div>
                </div>
                {completeness < 100 && (
                  <p className="text-[9px] text-indigo-500/80 dark:text-indigo-400/60 mt-1.5 font-medium leading-tight">
                    Completa tu perfil para ganar más confianza de los clientes.
                  </p>
                )}
              </div>
            </div>
            <nav className="p-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible custom-scrollbar">
              {sections.filter(s => !s.hide).map((section) => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id as any)}
                  className={`flex-shrink-0 lg:w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    activeSection === section.id
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <section.icon size={18} />
                  <span className="whitespace-nowrap">{section.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          {activeSection === 'favoritos' ? (
            <UserFavoritesSection />
          ) : activeSection === 'presupuestos' ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <FolderOpen className="text-blue-600" size={24} />
                    <span>Mis Presupuestos</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Historial de cotizaciones guardadas, cómputos de obra y exportación a PDF oficial.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/presupuestar"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all"
                  >
                    <FileText size={14} />
                    <span>Armar Nuevo Presupuesto</span>
                  </Link>
                </div>
              </div>
              <MisPresupuestos />
            </div>
          ) : activeSection === 'chats' ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <MessageSquare className="text-indigo-600" size={24} />
                    <span>Mis Chats & Presupuestos</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Conversaciones privadas, cotizaciones enviadas y consultas recibidas en tiempo real.
                  </p>
                </div>
                <Link
                  to="/chats"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all"
                >
                  <MessageSquare size={14} />
                  <span>Abrir Centro de Mensajes</span>
                </Link>
              </div>

              <div className="p-8 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                  <MessageSquare size={28} />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Historial de Consultas y Presupuestos
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  Accedé rápidamente a tus conversaciones con profesionales de Bahía Blanca, revisá cotizaciones recibidas o continuá charlas previas sin intermediarios.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <Link
                    to="/chats"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition-all"
                  >
                    <span>Ir a Mis Chats</span>
                    <ExternalLink size={13} />
                  </Link>
                </div>
              </div>
            </div>
          ) : activeSection === 'presupuestar' ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <FileText className="text-emerald-600" size={24} />
                    <span>Presupuestar Online</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Herramienta digital para generar cotizaciones, cómputos métricos y contratos en Bahía Blanca.
                  </p>
                </div>
              </div>

              <div className="p-8 rounded-3xl bg-gradient-to-br from-emerald-50 via-teal-50 to-white dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-bold">
                  <Sparkles size={13} />
                  <span>Cómputo & Cotizador Oficial</span>
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  Generá presupuestos claros y profesionales en segundos
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  Sumá ítems de mano de obra y materiales, calculá totales con seña y saldo, agregá plazos de obra estimados y exportá contratos en PDF con validez entre partes.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    to="/presupuestar"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md hover:scale-102 transition-all"
                  >
                    <span>Iniciar Generador de Presupuesto</span>
                    <ExternalLink size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveSection('presupuestos')}
                    className="px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    Ver Presupuestos Guardados
                  </button>
                </div>
              </div>
            </div>
          ) : activeSection === 'cuadrilla' && formData.rol === 'profesional' ? (
            <CuadrillaManager />
          ) : (
            <>
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {sections.find(s => s.id === activeSection)?.label}
                </h2>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? <RefreshCw className="animate-spin" size={18} /> : <Save size={18} />}
                  Guardar
                </button>
              </div>

              {success && (
                <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-xl flex items-center border border-green-100 dark:border-green-800">
                  <CheckCircle size={20} className="mr-3" /> Perfil actualizado correctamente.
                </div>
              )}

              {error && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-xl flex items-center border border-red-100 dark:border-red-800">
                  <AlertCircle size={20} className="mr-3" /> {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-8">
                {activeSection === 'datos' && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 gap-4">
                  <div 
                    onClick={() => setFormData({...formData, rol: 'cliente'})}
                    className={`cursor-pointer p-4 rounded-xl border-2 flex flex-col items-center gap-2 ${formData.rol === 'cliente' ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'border-gray-100 dark:border-gray-700'}`}
                  >
                    <User size={32} />
                    <span className="font-bold">Soy Cliente</span>
                  </div>
                  <div 
                    onClick={() => setFormData({...formData, rol: 'profesional'})}
                    className={`cursor-pointer p-4 rounded-xl border-2 flex flex-col items-center gap-2 ${formData.rol === 'profesional' ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'border-gray-100 dark:border-gray-700'}`}
                  >
                    <Briefcase size={32} />
                    <span className="font-bold">Soy Profesional</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="flex-1 w-full">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Nombre Completo</label>
                    <input type="text" name="nombre" value={formData.nombre} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div className="flex-1 w-full">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Nombre del Negocio (Opcional)</label>
                    <input type="text" name="nombreNegocio" value={formData.nombreNegocio} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Ej: Electricidad Bahía" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Zona (Barrio)</label>
                    <input 
                      type="text" 
                      name="zona" 
                      value={formData.zona} 
                      onChange={handleChange} 
                      className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 outline-none focus:ring-2 focus:ring-indigo-500" 
                      list="zonas-list"
                      placeholder="Ej: Centro, Patagonia..."
                    />
                    <datalist id="zonas-list">
                      {ZONAS.map(z => <option key={z} value={z} />)}
                    </datalist>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'profesional' && formData.rol === 'profesional' && (
              <div className="space-y-8">
                <VipButton />
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">Rubros (Hasta 5)</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-2 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700 custom-scrollbar">
                      {PROFESSIONS.map(p => {
                        const isSelected = formData.rubros.includes(p.name);
                        return (
                          <button key={p.name} type="button" onClick={() => setFormData({...formData, rubros: isSelected ? formData.rubros.filter(r => r !== p.name) : formData.rubros.length < 5 ? [...formData.rubros, p.name] : formData.rubros})} className={`flex items-center gap-2 p-3 rounded-xl border transition-all text-sm ${isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600'}`}>
                            <p.icon size={16} /> <span className="truncate">{p.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Descripción</label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">Plantillas listas:</span>
                        {getDescriptionTemplatesForRubro(formData.rubros[0]).map((tpl, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setFormData({ ...formData, descripcion: tpl })}
                            className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition-colors cursor-pointer"
                          >
                            ✨ Opción {idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea name="descripcion" rows={5} value={formData.descripcion} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <input type="tel" name="telefono" value={formData.telefono} onChange={handleChange} placeholder="WhatsApp" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700" />
                    <input type="email" name="contactEmail" value={formData.contactEmail} onChange={handleChange} placeholder="Email de contacto" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700" />
                    
                    <input type="text" name="direccion" value={formData.direccion} onChange={handleChange} placeholder="Dirección" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700" />
                    
                    <input type="text" name="cuit" value={formData.cuit} onChange={handleChange} placeholder="CUIT/CUIL" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700 cursor-pointer">
                      <input type="checkbox" checked={formData.haceFactura} onChange={(e) => setFormData({...formData, haceFactura: e.target.checked})} className="w-5 h-5 text-indigo-600" />
                      <span className="font-bold text-gray-700 dark:text-gray-300">Emito Factura</span>
                    </label>
                    <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700 cursor-pointer">
                      <input type="checkbox" checked={formData.haceUrgencias} onChange={(e) => setFormData({...formData, haceUrgencias: e.target.checked})} className="w-5 h-5 text-red-600" />
                      <span className="font-bold text-gray-700 dark:text-gray-300">Urgencias 24hs</span>
                    </label>
                    <label className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700 cursor-pointer">
                      <input type="checkbox" checked={formData.matriculado} onChange={(e) => setFormData({...formData, matriculado: e.target.checked})} className="w-5 h-5 text-blue-600" />
                      <span className="font-bold text-gray-700 dark:text-gray-300">Matriculado</span>
                    </label>
                  </div>

                  <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700">
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300">Días de Atención</label>
                    <div className="flex flex-wrap gap-2">
                      {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day, index) => {
                        const isSelected = formData.diasDisponibilidad.includes(index);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => {
                              const newDays = isSelected
                                ? formData.diasDisponibilidad.filter(d => d !== index)
                                : [...formData.diasDisponibilidad, index].sort();
                              setFormData({ ...formData, diasDisponibilidad: newDays });
                            }}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                                : 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-indigo-400'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sistema de Garantía Vecinal Bahía Oficios */}
                  <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-amber-50 via-yellow-50/70 to-amber-100/60 dark:from-amber-950/40 dark:via-slate-800 dark:to-amber-900/20 border-2 border-amber-300/80 dark:border-amber-700/60 space-y-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 via-yellow-400 to-amber-600 text-amber-950 flex items-center justify-center shrink-0 shadow-sm">
                          <Award size={22} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-black text-amber-950 dark:text-amber-100">
                              Garantía Vecinal Bahía Oficios
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-black uppercase">
                              Sello Dorado
                            </span>
                          </div>
                          <p className="text-xs text-amber-900/80 dark:text-amber-200/80 mt-0.5 leading-relaxed">
                            Activá el distintivo dorado en tu perfil y presupuestos PDF ofreciendo 30, 60 o 90 días de respaldo por escrito en tus reparaciones.
                          </p>
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 cursor-pointer shrink-0 shadow-2xs">
                        <input
                          type="checkbox"
                          checked={formData.garantiaVecinal.activa}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              garantiaVecinal: {
                                ...formData.garantiaVecinal,
                                activa: e.target.checked
                              }
                            })
                          }
                          className="w-5 h-5 text-amber-600 rounded focus:ring-amber-500"
                        />
                        <span className="text-xs font-black text-amber-950 dark:text-amber-100">
                          {formData.garantiaVecinal.activa ? 'Garantía Activa' : 'Activar Garantía'}
                        </span>
                      </label>
                    </div>

                    {formData.garantiaVecinal.activa && (
                      <div className="space-y-4 pt-3 border-t border-amber-200/80 dark:border-amber-800/50 animate-in fade-in">
                        <div>
                          <label className="block text-xs font-bold text-amber-950 dark:text-amber-200 mb-2">
                            Plazo de respaldo por escrito:
                          </label>
                          <div className="grid grid-cols-3 gap-2.5">
                            {([30, 60, 90] as const).map((dias) => {
                              const selected = formData.garantiaVecinal.dias === dias;
                              return (
                                <button
                                  key={dias}
                                  type="button"
                                  onClick={() =>
                                    setFormData({
                                      ...formData,
                                      garantiaVecinal: {
                                        ...formData.garantiaVecinal,
                                        dias
                                      }
                                    })
                                  }
                                  className={`p-3 rounded-xl border-2 text-center transition-all cursor-pointer ${
                                    selected
                                      ? 'bg-gradient-to-br from-amber-400 to-amber-500 border-amber-600 text-amber-950 shadow-md scale-[1.02]'
                                      : 'bg-white dark:bg-slate-900 border-amber-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                                  }`}
                                >
                                  <div className="text-lg font-black leading-none">{dias} días</div>
                                  <div className="text-[10px] font-bold mt-1 opacity-80">
                                    {dias === 30 ? 'Reparaciones rápidas' : dias === 60 ? 'Instalaciones estándar' : 'Respaldo Premium'}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-amber-950 dark:text-amber-200 mb-1.5">
                            Condiciones de la garantía escrita (opcional):
                          </label>
                          <textarea
                            rows={2}
                            value={formData.garantiaVecinal.condiciones}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                garantiaVecinal: {
                                  ...formData.garantiaVecinal,
                                  condiciones: e.target.value
                                }
                              })
                            }
                            placeholder="Ej: Cubre fallas de mano de obra e instalación con entrega de comprobante escrito. No cubre mal uso o materiales provistos defectuosos."
                            className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                          />
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {[
                              'Cubre 100% mano de obra e instalación con comprobante escrito.',
                              'Revisión y ajuste sin cargo ante cualquier desperfecto de la reparación.',
                              'Incluye garantía escrita en instalaciones de gas, agua o electricidad.'
                            ].map((preset, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() =>
                                  setFormData({
                                    ...formData,
                                    garantiaVecinal: {
                                      ...formData.garantiaVecinal,
                                      condiciones: preset
                                    }
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-[10.5px] font-semibold text-amber-900 dark:text-amber-300 hover:bg-amber-100 cursor-pointer"
                              >
                                + Usar texto sugerido {i + 1}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 mb-1.5">
                            Vista previa de tu sello dorado en el perfil:
                          </span>
                          <GarantiaVecinalBadge garantia={formData.garantiaVecinal} variant="hero" />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><CreditCard /> Mercado Pago</h3>
                    <p className="text-sm text-gray-600 mb-6">Vinculá tu cuenta para cobrar señas.</p>
                    {currentUser?.mpConnect?.access_token ? (
                      <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-green-800 font-bold">Cuenta Vinculada</div>
                    ) : (
                      <button type="button" onClick={() => window.location.href = `https://auth.mercadopago.com.ar/authorization?client_id=6870942065529124&response_type=code&platform_id=mp&redirect_uri=${encodeURIComponent(window.location.origin + '/profile')}`} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold">Vincular MP</button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'portafolio' && formData.rol === 'profesional' && (
              <div className="space-y-8">
                {/* Banner de Incentivo de Carga de Fotos */}
                <div className="bg-gradient-to-r from-amber-500/10 via-indigo-500/10 to-purple-500/10 dark:from-amber-950/40 dark:via-indigo-950/40 dark:to-purple-950/40 border border-amber-300/80 dark:border-amber-700/60 rounded-3xl p-6 sm:p-7 shadow-sm">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-amber-400 text-slate-950 rounded-2xl flex-shrink-0 shadow-sm">
                        <Camera size={26} />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="text-xs font-black uppercase tracking-wider bg-amber-300 dark:bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full">
                            Incentivo Clave de Confianza
                          </span>
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            {existingWorkImages.length + newWorkFiles.length} de 2 fotos recomendadas
                          </span>
                        </div>
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                          Añadir al menos 2 fotos de trabajos duplica tu tasa de contacto (+100%)
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                          En Bahía Blanca, los vecinos eligen contratar profesionales que exhiben fotos reales de obras, reparaciones o instalaciones finalizadas. Cargar fotos genera máxima confianza y multiplica los presupuestos recibidos.
                        </p>
                      </div>
                    </div>

                    {(existingWorkImages.length + newWorkFiles.length) >= 2 ? (
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-100/90 dark:bg-emerald-950/80 px-4 py-2.5 rounded-2xl flex-shrink-0 border border-emerald-300 dark:border-emerald-800">
                        <CheckCircle size={16} className="text-emerald-600 dark:text-emerald-400" />
                        <span>Meta alcanzada ({existingWorkImages.length + newWorkFiles.length} fotos)</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-100 bg-amber-200/90 dark:bg-amber-900/60 px-4 py-2.5 rounded-2xl flex-shrink-0 border border-amber-300 dark:border-amber-700">
                        <span>Faltan {2 - (existingWorkImages.length + newWorkFiles.length)} para duplicar contactos</span>
                      </div>
                    )}
                  </div>
                </div>

                <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} className={`border-2 border-dashed rounded-2xl p-12 text-center ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200'}`}>
                  <input type="file" id="work-images" multiple accept="image/*" className="hidden" onChange={handleWorkImagesChange} />
                  <label htmlFor="work-images" className="cursor-pointer flex flex-col items-center gap-4">
                    <Upload size={32} className="text-indigo-600" />
                    <p className="font-bold">Arrastrá tus fotos acá o hacé clic</p>
                  </label>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {existingWorkImages.map((item, idx) => (
                    <div key={`ex-${idx}`} className="group relative aspect-square rounded-xl overflow-hidden border border-gray-200">
                      <img src={item.url} className="w-full h-full object-cover" />
                      <button type="button" aria-label="Eliminar foto de trabajos anteriores" onClick={() => removeExistingWorkImage(idx)} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100"><Trash2 size={12} /></button>
                      <button type="button" aria-label="Seleccionar como foto de portada" onClick={() => setFormData({...formData, fotoPortada: item.url})} className={`absolute bottom-1 right-1 p-1 rounded-full ${formData.fotoPortada === item.url ? 'bg-yellow-500 text-white' : 'bg-white text-gray-600 opacity-0 group-hover:opacity-100'}`}><Star size={12} fill={formData.fotoPortada === item.url ? "currentColor" : "none"} /></button>
                    </div>
                  ))}
                  {newWorkPreviews.map((url, idx) => {
                    const progress = worksUploadProgress[idx] || 0;
                    return (
                      <div key={`new-${idx}`} className="relative aspect-square rounded-xl overflow-hidden border-2 border-indigo-500">
                        <img src={url} className="w-full h-full object-cover" />
                        {progress > 0 && progress < 100 && (
                          <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white p-2">
                            <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden mb-1">
                              <motion.div 
                                className="h-full bg-indigo-500"
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-bold">{Math.round(progress)}%</span>
                          </div>
                        )}
                        <button type="button" aria-label="Eliminar foto nueva" onClick={() => removeNewWorkImage(idx)} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full"><Trash2 size={12} /></button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeSection === 'precios' && formData.rol === 'profesional' && (
              <div className="space-y-6">
                {formData.preciosReferencia.map((item, idx) => (
                  <div key={idx} className="flex gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700">
                    <input type="text" value={item.servicio} onChange={(e) => updatePriceReference(idx, 'servicio', e.target.value)} placeholder="Servicio" className="flex-1 px-4 py-2 rounded-xl border" />
                    <input type="text" value={item.precio} onChange={(e) => updatePriceReference(idx, 'precio', e.target.value)} placeholder="Precio" className="w-32 px-4 py-2 rounded-xl border" />
                    <button type="button" aria-label="Eliminar precio de referencia" onClick={() => removePriceReference(idx)} className="text-red-500"><Trash2 size={20} /></button>
                  </div>
                ))}
                <button type="button" onClick={addPriceReference} className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-500 hover:text-indigo-600 transition-all font-bold">+ Agregar Precio</button>
              </div>
            )}

            {activeSection === 'verificacion' && formData.rol === 'profesional' && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* DNI Upload */}
                  <div className="flex flex-col items-center gap-6 p-8 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700">
                    <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Foto DNI (Frente)</h3>
                    <div className="relative w-full aspect-[1.6/1] bg-white dark:bg-gray-700 rounded-2xl border-2 border-dashed border-gray-200 overflow-hidden flex items-center justify-center">
                      {dniPreview ? <img src={dniPreview} className="w-full h-full object-cover" /> : <FileText size={48} className="text-gray-300" />}
                      {dniUploadStatus === 'uploading' && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-white p-4">
                          <div className="w-full max-w-[200px] h-2 bg-white/20 rounded-full overflow-hidden mb-2">
                            <motion.div 
                              className="h-full bg-indigo-500"
                              initial={{ width: 0 }}
                              animate={{ width: `${dniUploadProgress}%` }}
                            />
                          </div>
                          <span className="text-sm font-bold">Subiendo {Math.round(dniUploadProgress)}%</span>
                        </div>
                      )}
                    </div>
                    <label className="cursor-pointer bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center gap-2">
                      <Camera size={20} /> {dniPreview ? 'Cambiar Foto' : 'Subir Foto DNI'}
                      <input type="file" accept="image/*" className="hidden" onChange={handleDniChange} />
                    </label>
                  </div>

                  {/* Matricula Upload */}
                  <div className="flex flex-col items-center gap-6 p-8 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700">
                    <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Credencial de Matrícula</h3>
                    <div className="relative w-full aspect-[1.6/1] bg-white dark:bg-gray-700 rounded-2xl border-2 border-dashed border-gray-200 overflow-hidden flex items-center justify-center">
                      {matriculaPreview ? <img src={matriculaPreview} className="w-full h-full object-cover" /> : <BadgeCheck size={48} className="text-gray-300" />}
                      {matriculaUploadStatus === 'uploading' && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-white p-4">
                          <div className="w-full max-w-[200px] h-2 bg-white/20 rounded-full overflow-hidden mb-2">
                            <motion.div 
                              className="h-full bg-indigo-500"
                              initial={{ width: 0 }}
                              animate={{ width: `${matriculaUploadProgress}%` }}
                            />
                          </div>
                          <span className="text-sm font-bold">Subiendo {Math.round(matriculaUploadProgress)}%</span>
                        </div>
                      )}
                    </div>
                    <label className="cursor-pointer bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center gap-2">
                      <Camera size={20} /> {matriculaPreview ? 'Cambiar Foto' : 'Subir Matrícula'}
                      <input type="file" accept="image/*" className="hidden" onChange={handleMatriculaChange} />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'preferencias' && (
              <div className="space-y-8">
                <div className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Sun size={20} className="text-indigo-600" />
                    Apariencia
                  </h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-gray-800 dark:text-gray-200">Modo Oscuro</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Cambia entre el tema claro y oscuro de la aplicación.</p>
                    </div>
                    <button 
                      type="button"
                      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${resolvedTheme === 'dark' ? 'bg-indigo-600' : 'bg-gray-200'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${resolvedTheme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </form>
        </>
      )}
    </div>
      </div>
    </div>
  );
};
