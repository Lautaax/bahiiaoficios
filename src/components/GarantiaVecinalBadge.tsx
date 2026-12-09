import React from 'react';
import { Award, ShieldCheck, CheckCircle2, FileCheck2, Sparkles } from 'lucide-react';
import { GarantiaVecinal } from '../types';

interface GarantiaVecinalBadgeProps {
  garantia?: GarantiaVecinal | null;
  variant?: 'pill' | 'hero' | 'certificate';
  professionalName?: string;
  className?: string;
}

export const GarantiaVecinalBadge: React.FC<GarantiaVecinalBadgeProps> = ({
  garantia,
  variant = 'pill',
  professionalName,
  className = ''
}) => {
  if (!garantia?.activa || !garantia?.dias) {
    return null;
  }

  const { dias, condiciones } = garantia;

  // Compact metallic gold pill for directory cards
  if (variant === 'pill') {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-amber-950 font-black text-[10.5px] shadow-sm border border-amber-300/90 tracking-tight ${className}`}
        title={`Garantía Vecinal Bahía Oficios: ${dias} días de respaldo por escrito en reparaciones`}
      >
        <Award size={12} className="text-amber-900 fill-amber-100 shrink-0" />
        <span>Garantía Vecinal {dias} días</span>
      </div>
    );
  }

  // Prominent golden seal for PublicProfile sidebar
  if (variant === 'hero') {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl p-3.5 bg-gradient-to-br from-amber-50 via-yellow-50 to-amber-100/90 dark:from-amber-950/60 dark:via-yellow-950/40 dark:to-amber-900/40 border-2 border-amber-400/90 dark:border-amber-500/70 shadow-sm ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 via-yellow-400 to-amber-600 text-amber-950 flex items-center justify-center shrink-0 shadow-md ring-2 ring-amber-200 dark:ring-amber-700">
            <Award size={22} className="stroke-[2.2]" />
          </div>
          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <Sparkles size={11} className="text-amber-500" />
              <span>Garantía Vecinal Bahía Oficios</span>
            </div>
            <div className="text-sm font-black text-amber-950 dark:text-amber-100 leading-tight mt-0.5">
              {dias} días de respaldo por escrito
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Full golden certificate card for PublicProfile main content
  return (
    <div
      className={`relative overflow-hidden rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-amber-50 via-yellow-50/80 to-amber-100/70 dark:from-amber-950/50 dark:via-slate-900 dark:to-amber-900/30 border-2 border-amber-400/80 dark:border-amber-600/60 shadow-md ${className}`}
    >
      {/* Subtle decorative corner glow */}
      <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-amber-300/30 dark:bg-amber-500/10 blur-2xl" />

      <div className="relative flex flex-col sm:flex-row sm:items-start gap-5">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-amber-950 flex flex-col items-center justify-center shrink-0 shadow-lg ring-4 ring-amber-200/70 dark:ring-amber-700/40">
          <Award size={26} className="stroke-[2.2]" />
          <span className="text-[10px] font-black leading-none mt-0.5">{dias} DÍAS</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/90 text-amber-950 text-[10px] font-black uppercase tracking-wider shadow-2xs">
              <ShieldCheck size={12} />
              Distintivo Dorado Oficial
            </span>
            <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
              Respaldo escrito en Bahía Blanca
            </span>
          </div>

          <h2 className="text-xl font-black text-amber-950 dark:text-amber-100 tracking-tight">
            Garantía Vecinal Bahía Oficios — {dias} días
          </h2>

          <p className="text-sm text-amber-900/90 dark:text-amber-200/90 mt-1.5 leading-relaxed">
            {professionalName ? <strong>{professionalName}</strong> : 'Este profesional'} ofrece{' '}
            <strong>{dias} días de garantía por escrito</strong> sobre la mano de obra y las reparaciones realizadas, brindando tranquilidad real a vecinos de Bahía Blanca.
          </p>

          {condiciones && condiciones.trim().length > 0 && (
            <div className="mt-3 p-3.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-amber-300/70 dark:border-amber-700/50 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2.5">
              <FileCheck2 size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-amber-900 dark:text-amber-300 block mb-0.5">
                  Alcance de la garantía por escrito:
                </span>
                <p className="leading-relaxed whitespace-pre-line">{condiciones}</p>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold text-amber-900 dark:text-amber-200">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 size={14} className="text-amber-600 dark:text-amber-400" />
              Comprobante de trabajo
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 size={14} className="text-amber-600 dark:text-amber-400" />
              Revisión sin cargo por fallas de ejecución
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 size={14} className="text-amber-600 dark:text-amber-400" />
              Sello verificado en presupuestos PDF
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
