import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Camera,
  ShieldCheck,
  Award,
  Share2,
  Sparkles,
  ChevronRight,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { User } from '../types';

interface OnboardingChecklistCardProps {
  user: User;
  onGoToPhoto: () => void;
  onGoToVerification: () => void;
  onGoToGarantiaOrCuadrilla: (target: 'garantia' | 'cuadrilla') => void;
  onOpenStatusCard: () => void;
}

export const OnboardingChecklistCard: React.FC<OnboardingChecklistCardProps> = ({
  user,
  onGoToPhoto,
  onGoToVerification,
  onGoToGarantiaOrCuadrilla,
  onOpenStatusCard
}) => {
  const [sharedStatus, setSharedStatus] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`bahia_oficios_status_shared_${user.uid}`) === 'true';
    } catch {
      return false;
    }
  });
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ uid?: string }>).detail;
      if (!detail?.uid || detail.uid === user.uid) {
        setSharedStatus(true);
      }
    };
    window.addEventListener('status_card_shared', handler);
    return () => window.removeEventListener('status_card_shared', handler);
  }, [user.uid]);

  const proInfo = user.profesionalInfo;
  const hasRealPhoto = Boolean(
    user.fotoUrl && !user.fotoUrl.includes('ui-avatars.com') && user.fotoUrl.trim().length > 10
  );
  const hasVerification = Boolean(
    proInfo?.isVerified ||
      proInfo?.matriculaVerified ||
      proInfo?.fotoDni ||
      proInfo?.fotoMatricula
  );
  const hasTrustBoost = Boolean(
    proInfo?.garantiaVecinal?.activa || (proInfo?.cuadrilla && proInfo.cuadrilla.length > 0)
  );

  const steps = [
    {
      id: 'photo',
      title: 'Subí tu foto de perfil real',
      subtitle: 'Los perfiles con foto reciben 3 veces más consultas de vecinos.',
      done: hasRealPhoto,
      icon: Camera,
      actionLabel: 'Subir foto',
      onClick: onGoToPhoto
    },
    {
      id: 'verify',
      title: 'Verificá tu DNI o matrícula',
      subtitle: 'Activá el tilde azul Verificado y aparecés primero en búsquedas.',
      done: hasVerification,
      icon: ShieldCheck,
      actionLabel: 'Verificarme',
      onClick: onGoToVerification
    },
    {
      id: 'trust',
      title: 'Activá Garantía Vecinal o armá tu Cuadrilla',
      subtitle: 'Mostrá respaldo escrito (30/60/90d) o vinculá colegas de confianza.',
      done: hasTrustBoost,
      icon: Award,
      actionLabel: 'Activar',
      onClick: () => onGoToGarantiaOrCuadrilla('garantia')
    },
    {
      id: 'share',
      title: 'Compartí tu tarjeta en tu Estado de WhatsApp',
      subtitle: 'Descargá tu placa lista con código QR para sumar tus primeros clientes.',
      done: sharedStatus,
      icon: Share2,
      actionLabel: 'Ver tarjeta',
      onClick: onOpenStatusCard
    }
  ];

  const completedCount = steps.filter(s => s.done).length;
  const percent = completedCount * 25;

  // Si ya completó todo 100%, mostrar una versión compacta celebratoria colapsable
  if (completedCount === steps.length && collapsed) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-3xl border border-indigo-200/80 dark:border-indigo-900/70 shadow-sm overflow-hidden">
      <div className="p-5 sm:p-6 bg-gradient-to-r from-indigo-600 via-indigo-700 to-slate-900 text-white">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/15 px-2.5 py-0.5 rounded-full mb-2">
              <Sparkles size={12} className="text-amber-300" />
              <span>Primeros pasos para destacar tu perfil</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold">
              {percent === 100
                ? '¡Excelente! Tu perfil está completo al 100%'
                : `Tu perfil está al ${percent}% — Completá estas misiones rápidas`}
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100 mt-0.5">
              {percent === 100
                ? 'Ya tenés todo listo para aparecer arriba y recibir más mensajes por WhatsApp.'
                : 'Cada paso suma confianza y te posiciona más arriba cuando buscan en tu barrio.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
            aria-label={collapsed ? 'Expandir guía' : 'Contraer guía'}
          >
            {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </button>
        </div>

        {/* Barra de progreso */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-bold mb-1.5">
            <span>
              {completedCount} de {steps.length} misiones listas
            </span>
            <span className="text-emerald-300">{percent}%</span>
          </div>
          <div className="h-2.5 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(8, percent)}%` }}
            />
          </div>
        </div>
      </div>

      {!collapsed && (
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {steps.map(step => {
            const StepIcon = step.icon;
            return (
              <div
                key={step.id}
                className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                  step.done
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/60'
                    : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                      step.done
                        ? 'bg-emerald-500 text-white'
                        : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    <StepIcon size={17} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {step.done ? (
                        <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                      ) : (
                        <Circle size={15} className="text-slate-300 dark:text-slate-600 shrink-0" />
                      )}
                      <h3
                        className={`text-sm font-bold leading-snug ${
                          step.done
                            ? 'text-emerald-900 dark:text-emerald-200 line-through decoration-emerald-400/70'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      {step.subtitle}
                    </p>
                    {step.id === 'trust' && !step.done && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onGoToGarantiaOrCuadrilla('garantia')}
                          className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/50 px-2.5 py-1 rounded-lg hover:bg-amber-200/80 cursor-pointer"
                        >
                          Activar Garantía
                        </button>
                        <button
                          type="button"
                          onClick={() => onGoToGarantiaOrCuadrilla('cuadrilla')}
                          className="text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-sky-100/80 dark:bg-sky-950/50 px-2.5 py-1 rounded-lg hover:bg-sky-200/80 cursor-pointer"
                        >
                          Armar Cuadrilla
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {!step.done && step.id !== 'trust' && (
                  <button
                    type="button"
                    onClick={step.onClick}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 cursor-pointer transition-colors"
                  >
                    <span>{step.actionLabel}</span>
                    <ChevronRight size={13} />
                  </button>
                )}

                {step.done && (
                  <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-2.5 py-1 rounded-lg shrink-0">
                    +25%
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
