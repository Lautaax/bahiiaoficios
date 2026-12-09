import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, limit, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { CuadrillaMember, User } from '../types';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  UserPlus,
  Trash2,
  Save,
  CheckCircle2,
  MapPin,
  Star,
  BadgeCheck,
  Briefcase,
  Sparkles,
  ExternalLink,
  HardHat,
  AlertCircle,
  MessageCircle,
  Copy,
  Check
} from 'lucide-react';
import { CachedImage } from './CachedImage';

const SUGGESTED_ROLES = [
  'Electricista de confianza',
  'Plomero / Sanitarista',
  'Gasista matriculado',
  'Albañil / Obra gruesa',
  'Techista / Zinguería',
  'Pintor de obra',
  'Durlero / Yesero',
  'Carpintero / Herrero',
  'Aire Acondicionado',
  'Arquitecto / MMO'
];

export const CuadrillaManager: React.FC = () => {
  const { currentUser } = useAuth();
  const [cuadrillaNombre, setCuadrillaNombre] = useState(
    currentUser?.profesionalInfo?.cuadrillaNombre || ''
  );
  const [cuadrillaDescripcion, setCuadrillaDescripcion] = useState(
    currentUser?.profesionalInfo?.cuadrillaDescripcion || ''
  );
  const [members, setMembers] = useState<CuadrillaMember[]>(
    currentUser?.profesionalInfo?.cuadrilla || []
  );

  // Directory search state
  const [allProfessionals, setAllProfessionals] = useState<User[]>([]);
  const [loadingPros, setLoadingPros] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRubroFilter, setSelectedRubroFilter] = useState('Todos');
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});

  // Save feedback
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inviteColleagueName, setInviteColleagueName] = useState('');
  const [inviteColleagueRubro, setInviteColleagueRubro] = useState('Electricista');
  const [inviteLinkCopied, setInviteLinkCopied] = useState(false);

  // Sync from currentUser changes
  useEffect(() => {
    if (currentUser?.profesionalInfo) {
      setCuadrillaNombre(currentUser.profesionalInfo.cuadrillaNombre || '');
      setCuadrillaDescripcion(currentUser.profesionalInfo.cuadrillaDescripcion || '');
      setMembers(currentUser.profesionalInfo.cuadrilla || []);
    }
  }, [currentUser?.uid]);

  // Load real registered professionals from Firestore
  useEffect(() => {
    const loadProfessionals = async () => {
      if (!currentUser) return;
      setLoadingPros(true);
      try {
        const q = query(
          collection(db, 'usuarios'),
          where('rol', '==', 'profesional'),
          limit(150)
        );
        const snap = await getDocs(q);
        const list = snap.docs
          .map(d => ({ uid: d.id, ...(d.data() as Omit<User, 'uid'>) }))
          .filter(u => u.uid !== currentUser.uid && u.profesionalInfo?.rubro);

        list.sort((a, b) => (b.profesionalInfo?.ratingAvg || 0) - (a.profesionalInfo?.ratingAvg || 0));
        setAllProfessionals(list);
      } catch (err) {
        console.error('Error cargando profesionales para cuadrilla:', err);
      } finally {
        setLoadingPros(false);
      }
    };
    loadProfessionals();
  }, [currentUser?.uid]);

  const availableRubros = useMemo(() => {
    const set = new Set<string>();
    allProfessionals.forEach(p => {
      if (p.profesionalInfo?.rubro) set.add(p.profesionalInfo.rubro);
    });
    return ['Todos', ...Array.from(set).sort()];
  }, [allProfessionals]);

  const filteredCandidates = useMemo(() => {
    const memberIds = new Set(members.map(m => m.uid));
    const q = searchTerm.trim().toLowerCase();

    return allProfessionals
      .filter(p => !memberIds.has(p.uid))
      .filter(p => {
        if (selectedRubroFilter !== 'Todos') {
          const matchesPrimary = p.profesionalInfo?.rubro === selectedRubroFilter;
          const matchesExtra = p.profesionalInfo?.rubros?.includes(selectedRubroFilter);
          if (!matchesPrimary && !matchesExtra) return false;
        }
        if (!q) return true;
        return (
          (p.nombre || '').toLowerCase().includes(q) ||
          (p.profesionalInfo?.rubro || '').toLowerCase().includes(q) ||
          (p.zona || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 12);
  }, [allProfessionals, members, searchTerm, selectedRubroFilter]);

  const handleAddMember = (pro: User) => {
    if (members.length >= 8) {
      setErrorMsg('Podés vincular hasta 8 profesionales de confianza en tu cuadrilla.');
      setTimeout(() => setErrorMsg(null), 4000);
      return;
    }

    const customRole =
      roleDrafts[pro.uid]?.trim() ||
      `${pro.profesionalInfo?.rubro || 'Profesional'} de confianza`;

    const newMember: CuadrillaMember = {
      uid: pro.uid,
      slug: pro.slug || pro.uid,
      nombre: pro.nombre,
      rubro: pro.profesionalInfo?.rubro || 'Oficio',
      zona: pro.zona || 'Bahía Blanca',
      fotoUrl: pro.fotoUrl || '',
      rolEnCuadrilla: customRole,
      isVerified: Boolean(pro.profesionalInfo?.isVerified),
      matriculado: Boolean(pro.profesionalInfo?.matriculado),
      matriculaVerified: Boolean(pro.profesionalInfo?.matriculaVerified),
      ratingAvg: pro.profesionalInfo?.ratingAvg || 0,
      telefono: pro.profesionalInfo?.telefono || ''
    };

    setMembers(prev => [...prev, newMember]);
    setSavedMsg(null);
  };

  const handleRemoveMember = (uid: string) => {
    setMembers(prev => prev.filter(m => m.uid !== uid));
    setSavedMsg(null);
  };

  const handleUpdateMemberRole = (uid: string, rolEnCuadrilla: string) => {
    setMembers(prev => prev.map(m => (m.uid === uid ? { ...m, rolEnCuadrilla } : m)));
  };

  const handleSaveCuadrilla = async () => {
    if (!currentUser) return;
    setSaving(true);
    setErrorMsg(null);
    setSavedMsg(null);

    try {
      const userRef = doc(db, 'usuarios', currentUser.uid);
      await updateDoc(userRef, {
        'profesionalInfo.cuadrillaNombre': cuadrillaNombre.trim(),
        'profesionalInfo.cuadrillaDescripcion': cuadrillaDescripcion.trim(),
        'profesionalInfo.cuadrilla': members
      });
      setSavedMsg('¡Tu Cuadrilla Multidisciplinaria se guardó y ya es visible en tu perfil público!');
      setTimeout(() => setSavedMsg(null), 5000);
    } catch (err) {
      console.error('Error guardando cuadrilla:', err);
      setErrorMsg('No se pudo guardar la cuadrilla. Intentá nuevamente.');
    } finally {
      setSaving(false);
    }
  };

  if (!currentUser || currentUser.rol !== 'profesional') {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header informativo */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-800/50 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3.5 rounded-2xl bg-sky-500/20 border border-sky-400/30 text-sky-300 shrink-0">
              <Users size={26} />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-200 text-[10px] font-black uppercase tracking-wider mb-1.5">
                <HardHat size={11} />
                Red de Equipos Multidisciplinarios
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                Armá tu Cuadrilla de Confianza
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Vinculá a tu electricista, plomero, gasista, techista o pintor habitual en Bahía Blanca. Los vecinos verán tu equipo completo directamente en tu perfil público para obras integrales.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveCuadrilla}
            disabled={saving}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg transition-all cursor-pointer disabled:opacity-50"
          >
            <Save size={16} />
            <span>{saving ? 'Guardando...' : 'Guardar Cuadrilla'}</span>
          </button>
        </div>
      </div>

      {/* Feedback */}
      {savedMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <AlertCircle size={18} className="text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Identidad del Equipo */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-4 shadow-xs">
        <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Sparkles size={16} className="text-sky-600 dark:text-sky-400" />
          Presentación de tu Cuadrilla
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Nombre del Equipo / Cuadrilla (opcional)
            </label>
            <input
              type="text"
              value={cuadrillaNombre}
              onChange={e => setCuadrillaNombre(e.target.value)}
              placeholder="Ej: Cuadrilla Integral Bahía Sur • Refacciones Llave en Mano"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Descripción corta de cómo trabajan juntos
            </label>
            <input
              type="text"
              value={cuadrillaDescripcion}
              onChange={e => setCuadrillaDescripcion(e.target.value)}
              placeholder="Ej: Coordinamos albañilería, electricidad y plomería en tiempos pactados."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Integrantes actuales de la cuadrilla */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-4 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Users size={16} className="text-indigo-600 dark:text-indigo-400" />
              Integrantes Vinculados ({members.length}/8)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cada colega aparecerá con su tarjeta y acceso directo a su perfil oficial.
            </p>
          </div>
          {members.length > 0 && (
            <button
              type="button"
              onClick={handleSaveCuadrilla}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
            </button>
          )}
        </div>

        {members.length === 0 ? (
          <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 text-center">
            <Users size={36} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Todavía no vinculaste colegas a tu cuadrilla
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Buscá abajo a tu electricista, plomero, gasista o constructor de confianza registrado en Bahía Oficios.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {members.map(member => (
              <div
                key={member.uid}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CachedImage
                      src={
                        member.fotoUrl ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(member.nombre)}&background=random`
                      }
                      alt={member.nombre}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      containerClassName="w-12 h-12 rounded-xl shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {member.nombre}
                        </span>
                        {(member.isVerified || member.matriculaVerified) && (
                          <BadgeCheck size={14} className="text-emerald-500 shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {member.rubro}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5 truncate">
                          <MapPin size={11} />
                          {member.zona}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      to={`/profesional/${member.slug || member.uid}`}
                      target="_blank"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors"
                      title="Ver perfil público"
                    >
                      <ExternalLink size={14} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(member.uid)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Quitar de la cuadrilla"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Rol dentro de tu cuadrilla
                  </label>
                  <input
                    type="text"
                    value={member.rolEnCuadrilla}
                    onChange={e => handleUpdateMemberRole(member.uid, e.target.value)}
                    placeholder="Ej: Electricista de confianza"
                    className="w-full px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Buscador de Profesionales para Vincular */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-4 shadow-xs">
        <div>
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <UserPlus size={16} className="text-emerald-600 dark:text-emerald-400" />
            Buscar y Vincular Colegas de Bahía Blanca
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Elegí el rol en tu equipo y hacé clic en <strong>"Vincular"</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, oficio o barrio (ej: Electricista, Villa Mitre)..."
              className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={selectedRubroFilter}
            onChange={e => setSelectedRubroFilter(e.target.value)}
            className="px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
          >
            {availableRubros.map(r => (
              <option key={r} value={r}>
                {r === 'Todos' ? 'Todos los rubros' : r}
              </option>
            ))}
          </select>
        </div>

        {loadingPros ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Cargando profesionales registrados en Bahía Blanca...
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
            No se encontraron colegas disponibles con ese filtro.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredCandidates.map(pro => {
              const info = pro.profesionalInfo!;
              return (
                <div
                  key={pro.uid}
                  className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 hover:border-sky-300 dark:hover:border-sky-700 transition-colors flex flex-col gap-2.5"
                >
                  <div className="flex items-center gap-3">
                    <CachedImage
                      src={
                        pro.fotoUrl ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(pro.nombre)}&background=random`
                      }
                      alt={pro.nombre}
                      className="w-11 h-11 rounded-full object-cover border border-white dark:border-slate-700 shrink-0"
                      containerClassName="w-11 h-11 rounded-full shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {pro.nombre}
                        </span>
                        {(info.isVerified || info.matriculaVerified) && (
                          <BadgeCheck size={14} className="text-emerald-500 shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                          <Briefcase size={11} />
                          {info.rubro}
                        </span>
                        <span>•</span>
                        <span>{pro.zona}</span>
                        {info.ratingAvg > 0 && (
                          <>
                            <span>•</span>
                            <span className="inline-flex items-center gap-0.5 font-bold text-amber-600 dark:text-amber-400">
                              <Star size={11} className="fill-amber-400 text-amber-400" />
                              {info.ratingAvg.toFixed(1)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      list={`roles-list-${pro.uid}`}
                      value={roleDrafts[pro.uid] ?? `${info.rubro} de confianza`}
                      onChange={e =>
                        setRoleDrafts(prev => ({ ...prev, [pro.uid]: e.target.value }))
                      }
                      placeholder="Rol en la cuadrilla..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                    <datalist id={`roles-list-${pro.uid}`}>
                      {SUGGESTED_ROLES.map(r => (
                        <option key={r} value={r} />
                      ))}
                    </datalist>

                    <button
                      type="button"
                      onClick={() => handleAddMember(pro)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
                    >
                      <UserPlus size={13} />
                      <span>Vincular</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Invitar colega que todavía no está registrado por WhatsApp */}
      <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-sky-50 dark:from-emerald-950/30 dark:via-slate-800 dark:to-sky-950/30 border border-emerald-200 dark:border-emerald-800/70 space-y-4 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0 shadow-sm">
            <MessageCircle size={20} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              ¿Tu colega todavía no está en Bahía Oficios? Invitalo por WhatsApp
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              Mandale un link directo para que cree su perfil gratis en 30 segundos y puedas sumarlo a tu cuadrilla.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Nombre de tu colega (opcional)
            </label>
            <input
              type="text"
              value={inviteColleagueName}
              onChange={e => setInviteColleagueName(e.target.value)}
              placeholder="Ej: Carlos"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Oficio de tu colega
            </label>
            <select
              value={inviteColleagueRubro}
              onChange={e => setInviteColleagueRubro(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              {[
                'Electricista',
                'Plomero',
                'Gasista',
                'Albañil',
                'Pintor',
                'Techista',
                'Durlock',
                'Herrero',
                'Carpintero',
                'Aire Acondicionado',
                'Arquitecto'
              ].map(oficio => (
                <option key={oficio} value={oficio}>
                  {oficio}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              const origin = typeof window !== 'undefined' ? window.location.origin : 'https://bahiaoficios.com';
              const params = new URLSearchParams({
                role: 'profesional',
                ref: 'cuadrilla',
                inviter: currentUser?.nombre || 'Un colega',
                rubro: inviteColleagueRubro
              });
              const inviteUrl = `${origin}/signup?${params.toString()}`;
              const greeting = inviteColleagueName.trim() ? `¡Hola ${inviteColleagueName.trim()}!` : '¡Hola!';
              const msg = `${greeting} Te quiero sumar como ${inviteColleagueRubro} a mi cuadrilla en *Bahía Oficios* para recomendar tu laburo y agarrar obras juntos en Bahía Blanca.\n\nCreá tu perfil gratis en 30 segundos acá (0% comisiones): 👇\n${inviteUrl}`;
              window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-5 py-3 rounded-xl text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
          >
            <MessageCircle size={16} />
            <span>Enviar invitación por WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              const origin = typeof window !== 'undefined' ? window.location.origin : 'https://bahiaoficios.com';
              const params = new URLSearchParams({
                role: 'profesional',
                ref: 'cuadrilla',
                inviter: currentUser?.nombre || 'Un colega',
                rubro: inviteColleagueRubro
              });
              const inviteUrl = `${origin}/signup?${params.toString()}`;
              try {
                await navigator.clipboard.writeText(inviteUrl);
                setInviteLinkCopied(true);
                setTimeout(() => setInviteLinkCopied(false), 2500);
              } catch {
                // ignore
              }
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-emerald-200 dark:border-slate-700 font-bold px-4 py-3 rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
          >
            {inviteLinkCopied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
            <span>{inviteLinkCopied ? '¡Link copiado!' : 'Copiar link de invitación'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
