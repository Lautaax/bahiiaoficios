import React, { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Download,
  Share2,
  Copy,
  Check,
  Smartphone,
  Square,
  Sparkles,
  X
} from 'lucide-react';
import { User } from '../types';

interface WhatsAppStatusCardGeneratorProps {
  user: User;
  onShared?: () => void;
  onClose?: () => void;
  compact?: boolean;
}

type CardFormat = 'story' | 'square';
type CardTheme = 'navy' | 'emerald' | 'gold';

const THEME_PALETTES: Record<
  CardTheme,
  {
    label: string;
    bgTop: string;
    bgBottom: string;
    accent: string;
    pillBg: string;
    pillText: string;
    swatch: string;
  }
> = {
  navy: {
    label: 'Azul Pro',
    bgTop: '#0f172a',
    bgBottom: '#1e1b4b',
    accent: '#6366f1',
    pillBg: '#4f46e5',
    pillText: '#ffffff',
    swatch: 'bg-indigo-600'
  },
  emerald: {
    label: 'Verde Obra',
    bgTop: '#064e3b',
    bgBottom: '#0f172a',
    accent: '#10b981',
    pillBg: '#059669',
    pillText: '#ffffff',
    swatch: 'bg-emerald-600'
  },
  gold: {
    label: 'Dorado Garantía',
    bgTop: '#1c1917',
    bgBottom: '#451a03',
    accent: '#f59e0b',
    pillBg: '#d97706',
    pillText: '#ffffff',
    swatch: 'bg-amber-500'
  }
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export const WhatsAppStatusCardGenerator: React.FC<WhatsAppStatusCardGeneratorProps> = ({
  user,
  onShared,
  onClose
}) => {
  const [format, setFormat] = useState<CardFormat>('story');
  const [theme, setTheme] = useState<CardTheme>(
    user.profesionalInfo?.garantiaVecinal?.activa ? 'gold' : 'navy'
  );
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://bahiaoficios.com';
  const profileUrl = `${origin}/profesional/${user.slug || user.uid}`;
  const proInfo = user.profesionalInfo;
  const rubroPrincipal = proInfo?.rubro || proInfo?.rubros?.[0] || 'Servicios y Oficios';
  const zonaText = user.zona || 'Bahía Blanca';
  const phoneDisplay = proInfo?.telefono || user.telefono || '';

  const markAsShared = () => {
    try {
      localStorage.setItem(`bahia_oficios_status_shared_${user.uid}`, 'true');
      window.dispatchEvent(new CustomEvent('status_card_shared', { detail: { uid: user.uid } }));
    } catch {
      // ignore
    }
    if (onShared) onShared();
  };

  useEffect(() => {
    let cancelled = false;

    const renderCard = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const isStory = format === 'story';
      const W = 1080;
      const H = isStory ? 1920 : 1080;
      canvas.width = W;
      canvas.height = H;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const palette = THEME_PALETTES[theme];

      // 1. Background gradient
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, palette.bgTop);
      grad.addColorStop(1, palette.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Decorative ambient glow circles
      ctx.save();
      const glow1 = ctx.createRadialGradient(W * 0.15, H * 0.12, 20, W * 0.15, H * 0.12, 460);
      glow1.addColorStop(0, `${palette.accent}55`);
      glow1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, W, H);

      const glow2 = ctx.createRadialGradient(W * 0.88, H * 0.85, 20, W * 0.88, H * 0.85, 500);
      glow2.addColorStop(0, `${palette.accent}44`);
      glow2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // 2. Top Brand Pill
      const topY = isStory ? 110 : 54;
      ctx.save();
      drawRoundedRect(ctx, W / 2 - 250, topY, 500, 66, 33);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BAHÍA OFICIOS • BAHÍA BLANCA', W / 2, topY + 34);
      ctx.restore();

      // 3. Avatar circle
      const avatarRadius = isStory ? 145 : 95;
      const avatarCenterY = isStory ? 395 : 245;

      // Outer ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, avatarCenterY, avatarRadius + 10, 0, Math.PI * 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.restore();

      let avatarDrawn = false;
      if (user.fotoUrl && !user.fotoUrl.includes('ui-avatars.com')) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Image CORS/load error'));
            img.src = user.fotoUrl!;
          });
          if (!cancelled) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(W / 2, avatarCenterY, avatarRadius, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            const scale = Math.max(
              (avatarRadius * 2) / img.width,
              (avatarRadius * 2) / img.height
            );
            const drawW = img.width * scale;
            const drawH = img.height * scale;
            ctx.drawImage(
              img,
              W / 2 - drawW / 2,
              avatarCenterY - drawH / 2,
              drawW,
              drawH
            );
            ctx.restore();
            avatarDrawn = true;
          }
        } catch {
          avatarDrawn = false;
        }
      }

      if (!avatarDrawn) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(W / 2, avatarCenterY, avatarRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        const initials = (user.nombre || 'BO')
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map(p => p[0].toUpperCase())
          .join('');
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${isStory ? 96 : 64}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initials || 'BO', W / 2, avatarCenterY + 4);
        ctx.restore();
      }

      // 4. Name & Trade
      let cursorY = avatarCenterY + avatarRadius + (isStory ? 72 : 48);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${isStory ? 62 : 48}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const displayTitle = user.nombreNegocio || user.nombre || 'Profesional Bahía Oficios';
      const nameLines = wrapText(ctx, displayTitle, W - 120, 2);
      for (const line of nameLines) {
        ctx.fillText(line, W / 2, cursorY);
        cursorY += isStory ? 70 : 54;
      }

      // Rubro pill
      cursorY += isStory ? 10 : 4;
      ctx.font = `800 ${isStory ? 36 : 28}px system-ui, -apple-system, sans-serif`;
      const rubroLabel = rubroPrincipal.toUpperCase();
      const pillW = Math.min(W - 140, Math.max(360, ctx.measureText(rubroLabel).width + 90));
      const pillH = isStory ? 72 : 56;
      drawRoundedRect(ctx, W / 2 - pillW / 2, cursorY - pillH / 2, pillW, pillH, pillH / 2);
      ctx.fillStyle = palette.pillBg;
      ctx.fill();
      ctx.fillStyle = palette.pillText;
      ctx.fillText(rubroLabel, W / 2, cursorY + 2);

      // Zona
      cursorY += isStory ? 78 : 54;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = `600 ${isStory ? 34 : 26}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(`Zona: ${zonaText} • Bahía Blanca`, W / 2, cursorY);

      // Badges line (Garantía / Verificado / Urgencias)
      const badgeTexts: string[] = [];
      if (proInfo?.garantiaVecinal?.activa) {
        badgeTexts.push(`Garantía Vecinal ${proInfo.garantiaVecinal.dias} días`);
      }
      if (proInfo?.isVerified || proInfo?.matriculaVerified) {
        badgeTexts.push('Perfil Verificado');
      }
      if (proInfo?.haceUrgencias) {
        badgeTexts.push('Urgencias 24hs');
      }
      if (badgeTexts.length === 0) {
        badgeTexts.push('Presupuestos por WhatsApp • Atención Directa');
      }

      cursorY += isStory ? 66 : 46;
      ctx.font = `700 ${isStory ? 28 : 22}px system-ui, -apple-system, sans-serif`;
      const badgeLine = badgeTexts.join('  •  ');
      ctx.fillStyle = '#fde68a';
      ctx.fillText(badgeLine, W / 2, cursorY);

      // 5. White QR & Contact Card
      const cardMarginX = isStory ? 90 : 80;
      const cardW = W - cardMarginX * 2;
      const cardY = isStory ? cursorY + 75 : cursorY + 42;
      const cardH = isStory ? 620 : 340;

      ctx.save();
      drawRoundedRect(ctx, cardMarginX, cardY, cardW, cardH, 40);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      // Grab hidden QRCodeCanvas
      const qrCanvas = qrContainerRef.current?.querySelector('canvas');

      if (isStory) {
        // Vertical layout inside white card
        const qrSize = 310;
        if (qrCanvas) {
          ctx.drawImage(qrCanvas, W / 2 - qrSize / 2, cardY + 46, qrSize, qrSize);
        }
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 34px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Escaneá o pedí tu presupuesto', W / 2, cardY + 410);

        if (phoneDisplay) {
          drawRoundedRect(ctx, W / 2 - 280, cardY + 455, 560, 74, 37);
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 34px system-ui, -apple-system, sans-serif';
          ctx.fillText(`WhatsApp: ${phoneDisplay}`, W / 2, cardY + 494);
        }

        ctx.fillStyle = '#64748b';
        ctx.font = '600 22px system-ui, -apple-system, sans-serif';
        const shortUrl = profileUrl.replace(/^https?:\/\//, '').slice(0, 48);
        ctx.fillText(shortUrl, W / 2, cardY + 572);
      } else {
        // Horizontal layout inside square card
        const qrSize = 240;
        const qrX = cardMarginX + 55;
        const qrY = cardY + (cardH - qrSize) / 2;
        if (qrCanvas) {
          ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
        }

        const textX = qrX + qrSize + 44;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 32px system-ui, -apple-system, sans-serif';
        ctx.fillText('Pedí tu presupuesto', textX, cardY + 95);

        ctx.fillStyle = '#475569';
        ctx.font = '600 24px system-ui, -apple-system, sans-serif';
        ctx.fillText('Escaneá el QR para ver mi perfil,', textX, cardY + 142);
        ctx.fillText('fotos de trabajos y reseñas.', textX, cardY + 176);

        if (phoneDisplay) {
          drawRoundedRect(ctx, textX, cardY + 215, 480, 66, 33);
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 28px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`WhatsApp: ${phoneDisplay}`, textX + 240, cardY + 250);
        }
      }

      // 6. Footer CTA
      if (isStory) {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '700 30px system-ui, -apple-system, sans-serif';
        ctx.fillText('Consultas sin compromiso • Atención en Bahía Blanca', W / 2, H - 95);
      }

      if (!cancelled) {
        try {
          setPreviewDataUrl(canvas.toDataURL('image/png'));
        } catch {
          // ignore tainted canvas fallback
        }
      }
    };

    const timer = setTimeout(renderCard, 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [format, theme, user, profileUrl, rubroPrincipal, zonaText, phoneDisplay, proInfo]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const cleanName = (user.nombre || 'profesional')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_');
      link.download = `Tarjeta_${format === 'story' ? 'EstadoWhatsApp' : 'Post'}_${cleanName}_BahiaOficios.png`;
      link.href = dataUrl;
      link.click();
      markAsShared();
    } finally {
      setBusy(false);
    }
  };

  const handleShareWhatsApp = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);

    const shareText = `¡Hola! Ya podés ver mis trabajos, reseñas y pedirme presupuesto online en Bahía Oficios 👇\n🔧 ${rubroPrincipal} en ${zonaText}, Bahía Blanca\n🔗 ${profileUrl}`;

    try {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        const file = new File([blob], 'mi-tarjeta-bahia-oficios.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${user.nombre} - ${rubroPrincipal}`,
            text: shareText
          });
          markAsShared();
          setBusy(false);
          return;
        }
      }
    } catch {
      // Fallback below
    }

    // Fallback: descargar imagen + abrir WhatsApp con el mensaje y enlace
    handleDownload();
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
    setBusy(false);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      markAsShared();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Hidden QR and rendering canvas */}
      <div ref={qrContainerRef} className="hidden" aria-hidden="true">
        <QRCodeCanvas value={profileUrl} size={320} level="M" includeMargin />
      </div>
      <canvas ref={canvasRef} className="hidden" />

      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-5 text-white flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full mb-1.5">
            <Sparkles size={12} />
            Listo para compartir
          </span>
          <h3 className="text-lg sm:text-xl font-extrabold leading-tight">
            Tu Tarjeta Digital para Estados de WhatsApp
          </h3>
          <p className="text-xs sm:text-sm text-emerald-50 mt-0.5">
            Descargala y subila a tu Estado de WhatsApp o Instagram para que tus clientes te recomienden y te pidan presupuestos.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Vista previa */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div
            className={`w-full ${
              format === 'story' ? 'max-w-[230px] aspect-[9/16]' : 'max-w-[300px] aspect-square'
            } rounded-2xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-700 bg-slate-900 flex items-center justify-center`}
          >
            {previewDataUrl ? (
              <img
                src={previewDataUrl}
                alt="Vista previa tarjeta digital"
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400">Generando tarjeta...</span>
            )}
          </div>
        </div>

        {/* Controles y botones */}
        <div className="lg:col-span-7 space-y-5">
          {/* Formato */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              1. Elegí el formato
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFormat('story')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border-2 transition-all cursor-pointer ${
                  format === 'story'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Smartphone size={15} />
                Estado WhatsApp (9:16)
              </button>
              <button
                type="button"
                onClick={() => setFormat('square')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border-2 transition-all cursor-pointer ${
                  format === 'square'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Square size={15} />
                Chat / Facebook (1:1)
              </button>
            </div>
          </div>

          {/* Color */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              2. Elegí el estilo
            </label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(THEME_PALETTES) as CardTheme[]).map(key => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTheme(key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    theme === key
                      ? 'border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${THEME_PALETTES[key].swatch}`} />
                  {THEME_PALETTES[key].label}
                </button>
              ))}
            </div>
          </div>

          {/* Botones de acción */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3.5 px-5 rounded-xl text-sm shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <Share2 size={18} />
              <span>Compartir en WhatsApp / Estado</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownload}
                disabled={busy}
                className="flex items-center justify-center gap-2 bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl text-xs sm:text-sm transition-all cursor-pointer"
              >
                <Download size={16} />
                <span>Descargar Imagen</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold py-3 px-4 rounded-xl text-xs sm:text-sm transition-all cursor-pointer"
              >
                {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                <span>{copied ? '¡Link copiado!' : 'Copiar link de perfil'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
