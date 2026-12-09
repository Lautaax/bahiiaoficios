import React, { useState, useMemo } from 'react';
import {
  Zap,
  Download,
  Share2,
  Plus,
  Trash2,
  User,
  Phone,
  DollarSign,
  CheckCircle2,
  Lock,
  Sparkles,
  FileText,
  Edit3,
  ChevronDown,
  ChevronUp,
  Award,
  ArrowRight,
  Clock,
  CreditCard,
  ListPlus
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { PROFESSIONS } from '../constants';
import { savePresupuesto } from '../utils/presupuestosStorage';

export interface BasicBudgetItem {
  id: string;
  concepto: string;
  precio: string;
}

export interface BasicBudgetBuildData {
  proNombre: string;
  proTelefono: string;
  proRubro: string;
  clienteNombre: string;
  clienteTelefono: string;
  tituloTrabajo: string;
  descripcionTrabajo: string;
  items: BasicBudgetItem[];
  useItemsBreakdown: boolean;
  useMoMatBreakdown: boolean;
  montoManoObra: number;
  montoMateriales: number;
  montoTotal: number;
  montoSena: number;
  formaPago: string;
  validezDias: string;
  garantiaDias?: number;
}

const parseMoney = (val: string | number): number => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const cleaned = val.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
};

/**
 * Genera un PDF limpio, moderno y minimalista (1 hoja) para el Modelo Básico
 */
export function buildBasicBudgetPdf(data: BasicBudgetBuildData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const today = new Date().toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  // Encabezado limpio y moderno
  doc.setFillColor(15, 36, 92); // #0f245c
  doc.rect(0, 0, pageWidth, 32, 'F');

  // Franja decorativa esmeralda sutil
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 32, pageWidth, 2.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(255, 255, 255);
  doc.text('PRESUPUESTO', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text('Bahía Oficios • Presupuesto Simple', margin, 21);
  doc.text('bahiaoficios.com', margin, 26.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`Fecha: ${today}`, pageWidth - margin, 14, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(167, 243, 208);
  doc.text(`Validez: ${data.validezDias}`, pageWidth - margin, 21, { align: 'right' });

  let y = 44;

  // Bloque de Profesional y Cliente (2 columnas limpias)
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 26, 3, 3, 'FD');

  const midX = margin + contentWidth / 2;
  doc.setDrawColor(226, 232, 240);
  doc.line(midX, y + 4, midX, y + 22);

  // Columna izquierda: Profesional
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('PROFESIONAL', margin + 5, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(data.proNombre || 'Profesional independiente', margin + 5, y + 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const proLine = [data.proRubro || 'Oficio', data.proTelefono ? `Tel: ${data.proTelefono}` : '']
    .filter(Boolean)
    .join('  •  ');
  doc.text(proLine, margin + 5, y + 19.5);

  // Columna derecha: Cliente
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('PARA (CLIENTE)', midX + 6, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(data.clienteNombre || 'A confirmar', midX + 6, y + 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(data.clienteTelefono ? `WhatsApp: ${data.clienteTelefono}` : 'Bahía Blanca', midX + 6, y + 19.5);

  y += 35;

  // Bloque principal: Trabajo a realizar
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(79, 70, 229);
  doc.text('TRABAJO PRESUPUESTADO', margin, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(data.tituloTrabajo || 'Servicio / Reparación', contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6.5 + 2;

  if (data.descripcionTrabajo.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    const descLines = doc.splitTextToSize(data.descripcionTrabajo.trim(), contentWidth);
    doc.text(descLines, margin, y);
    y += descLines.length * 5 + 4;
  }

  // Detalle rápido de ítems si el usuario los agregó
  const validItems = data.items.filter(it => it.concepto.trim() || parseMoney(it.precio) > 0);
  if (data.useItemsBreakdown && validItems.length > 0) {
    y += 2;
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, y, contentWidth, 8, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text('CONCEPTO', margin + 4, y + 5.3);
    doc.text('IMPORTE', pageWidth - margin - 4, y + 5.3, { align: 'right' });
    y += 11;

    validItems.forEach((it, idx) => {
      const priceNum = parseMoney(it.precio);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      const labelLines = doc.splitTextToSize(`${idx + 1}. ${it.concepto || 'Ítem'}`, contentWidth - 40);
      doc.text(labelLines, margin + 4, y);
      doc.setFont('helvetica', 'bold');
      doc.text(
        priceNum > 0 ? `$${priceNum.toLocaleString('es-AR')}` : 'Incluido',
        pageWidth - margin - 4,
        y,
        { align: 'right' }
      );
      y += Math.max(labelLines.length * 5, 6.5);
      doc.setDrawColor(241, 245, 249);
      doc.line(margin, y - 1.5, pageWidth - margin, y - 1.5);
      y += 2.5;
    });
  }

  // Desglose simple Mano de Obra / Materiales si el usuario lo activó
  if (data.useMoMatBreakdown && (data.montoManoObra > 0 || data.montoMateriales > 0)) {
    y += 3;
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, y, contentWidth, 18, 3, 3, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text('Mano de Obra:', margin + 5, y + 7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`$${data.montoManoObra.toLocaleString('es-AR')}`, pageWidth - margin - 5, y + 7, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('Materiales:', margin + 5, y + 13.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`$${data.montoMateriales.toLocaleString('es-AR')}`, pageWidth - margin - 5, y + 13.5, { align: 'right' });

    y += 23;
  }

  // Caja destacada de TOTAL FINAL
  y += 4;
  const totalBoxHeight = data.montoSena > 0 ? 34 : 24;
  doc.setFillColor(15, 36, 92);
  doc.roundedRect(margin, y, contentWidth, totalBoxHeight, 4, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(191, 219, 254);
  doc.text('TOTAL PRESUPUESTADO', margin + 6, y + 9);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text(`$${data.montoTotal.toLocaleString('es-AR')}`, pageWidth - margin - 6, y + 15.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`Forma de pago: ${data.formaPago}`, margin + 6, y + 16.5);

  if (data.montoSena > 0) {
    const saldo = Math.max(0, data.montoTotal - data.montoSena);
    doc.setDrawColor(59, 130, 246);
    doc.line(margin + 6, y + 21.5, pageWidth - margin - 6, y + 21.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(167, 243, 208);
    doc.text(
      `Seña para iniciar: $${data.montoSena.toLocaleString('es-AR')}   •   Saldo al finalizar: $${saldo.toLocaleString('es-AR')}`,
      margin + 6,
      y + 29
    );
  }

  y += totalBoxHeight + 10;

  // Garantía vecinal si está activa
  if (data.garantiaDias && data.garantiaDias > 0) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(251, 191, 36);
    doc.roundedRect(margin, y, contentWidth, 14, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(146, 64, 14);
    doc.text(
      `GARANTÍA VECINAL BAHÍA OFICIOS: ${data.garantiaDias} días de respaldo por escrito sobre este trabajo.`,
      margin + 5,
      y + 8.5
    );
    y += 20;
  }

  // Nota breve de validez
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Presupuesto válido por ${data.validezDias} a partir del ${today}. Ante cualquier consulta, respondé por WhatsApp.`,
    margin,
    y
  );

  // Pie de página discreto
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Generado gratis con Bahía Oficios (bahiaoficios.com) • Bahía Blanca',
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' }
  );

  const safeTitle = (data.tituloTrabajo || 'Trabajo').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_').slice(0, 32);
  const cleanFileName = `Presupuesto_Simple_${safeTitle || 'Trabajo'}_BahiaOficios.pdf`;
  return { doc, cleanFileName };
}

/**
 * Construye un mensaje de WhatsApp súper claro y directo para el Modelo Básico
 */
export function buildBasicWhatsAppText(data: BasicBudgetBuildData, cleanFileName: string): string {
  const saldo = Math.max(0, data.montoTotal - data.montoSena);
  const lines: string[] = [
    `*PRESUPUESTO • ${data.proNombre || 'Bahía Oficios'}*`,
    `📋 *Trabajo:* ${data.tituloTrabajo || data.proRubro || 'Servicio profesional'}`
  ];

  if (data.clienteNombre) {
    lines.push(`👤 *Para:* ${data.clienteNombre}`);
  }

  if (data.descripcionTrabajo.trim()) {
    lines.push(`📝 *Detalle:* ${data.descripcionTrabajo.trim()}`);
  }

  const validItems = data.items.filter(it => it.concepto.trim() || parseMoney(it.precio) > 0);
  if (data.useItemsBreakdown && validItems.length > 0) {
    lines.push('');
    lines.push('*Incluye:*');
    validItems.forEach(it => {
      const p = parseMoney(it.precio);
      lines.push(`• ${it.concepto || 'Ítem'}${p > 0 ? `: $${p.toLocaleString('es-AR')}` : ''}`);
    });
  }

  lines.push('');
  if (data.useMoMatBreakdown && (data.montoManoObra > 0 || data.montoMateriales > 0)) {
    if (data.montoManoObra > 0) lines.push(`🛠️ Mano de obra: $${data.montoManoObra.toLocaleString('es-AR')}`);
    if (data.montoMateriales > 0) lines.push(`🧱 Materiales: $${data.montoMateriales.toLocaleString('es-AR')}`);
  }

  lines.push(`💰 *TOTAL: $${data.montoTotal.toLocaleString('es-AR')}*`);

  if (data.montoSena > 0) {
    lines.push(`💵 Seña: $${data.montoSena.toLocaleString('es-AR')} | Saldo al finalizar: $${saldo.toLocaleString('es-AR')}`);
  }

  lines.push(`💳 *Forma de pago:* ${data.formaPago}`);
  lines.push(`⏳ *Validez:* ${data.validezDias}`);

  if (data.garantiaDias && data.garantiaDias > 0) {
    lines.push(`🛡️ *Garantía escrita:* ${data.garantiaDias} días (Garantía Vecinal Bahía Oficios)`);
  }

  lines.push('');
  lines.push(`📎 _Archivo PDF: ${cleanFileName}_`);
  lines.push(`✅ _Enviado con Bahía Oficios (bahiaoficios.com)_`);

  return lines.join('\n');
}

/**
 * Guarda en historial y suma al contador persistente
 */
export function persistBasicBudgetToHistory(data: BasicBudgetBuildData) {
  const validItems = data.items.filter(it => it.concepto.trim() || parseMoney(it.precio) > 0);
  const itemsFormatted = data.useItemsBreakdown && validItems.length > 0
    ? validItems.map(it => {
        const p = parseMoney(it.precio);
        return {
          id: it.id,
          tarea: it.concepto || 'Concepto',
          unidad: 'un',
          cantidad: 1,
          costoMatUnit: 0,
          costoMoUnit: p,
          subtotalMat: 0,
          subtotalMo: p,
          subtotalTotal: p
        };
      })
    : [
        {
          id: `basic-${Date.now()}`,
          tarea: data.tituloTrabajo || data.proRubro || 'Servicio profesional',
          unidad: 'un',
          cantidad: 1,
          costoMatUnit: data.useMoMatBreakdown ? data.montoMateriales : 0,
          costoMoUnit: data.useMoMatBreakdown ? data.montoManoObra : data.montoTotal,
          subtotalMat: data.useMoMatBreakdown ? data.montoMateriales : 0,
          subtotalMo: data.useMoMatBreakdown ? data.montoManoObra : data.montoTotal,
          subtotalTotal: data.montoTotal
        }
      ];

  const saldo = Math.max(0, data.montoTotal - data.montoSena);

  return savePresupuesto({
    titulo: data.tituloTrabajo || `${data.proRubro || 'Presupuesto'} - ${data.clienteNombre || 'Simple'}`,
    rubro: data.proRubro || 'Construcción y Oficios',
    fecha: new Date().toLocaleDateString('es-AR'),
    items: itemsFormatted,
    montoManoObra: data.useMoMatBreakdown ? data.montoManoObra : data.montoTotal,
    montoMateriales: data.useMoMatBreakdown ? data.montoMateriales : 0,
    montoTotal: data.montoTotal,
    montoSena: data.montoSena,
    montoSaldo: saldo,
    formaPago: data.formaPago,
    plazoEntrega: `Validez: ${data.validezDias}`,
    fechaInicio: 'A convenir',
    clienteNombre: data.clienteNombre,
    clienteTelefono: data.clienteTelefono,
    clienteDireccion: 'Bahía Blanca',
    proNombre: data.proNombre,
    proTelefono: data.proTelefono,
    observaciones: data.descripcionTrabajo
  }).catch(e => console.warn('Error guardando presupuesto básico en historial:', e));
}

interface PresupuestoBasicoFormProps {
  currentUser: any;
  proNombre: string;
  setProNombre: (val: string) => void;
  proTelefono: string;
  setProTelefono: (val: string) => void;
  proRubro: string;
  setProRubro: (val: string) => void;
  clienteNombre: string;
  setClienteNombre: (val: string) => void;
  clienteTelefono: string;
  setClienteTelefono: (val: string) => void;
  tituloTrabajo: string;
  setTituloTrabajo: (val: string) => void;
  descripcionTrabajo: string;
  setDescripcionTrabajo: (val: string) => void;
  montoTotal: string;
  setMontoTotal: (val: string) => void;
  montoManoObra: string;
  setMontoManoObra: (val: string) => void;
  montoMateriales: string;
  setMontoMateriales: (val: string) => void;
  montoSena: string;
  setMontoSena: (val: string) => void;
  formaPago: string;
  setFormaPago: (val: string) => void;
  onRequestAuth: (action: 'basic-pdf' | 'basic-whatsapp', data: BasicBudgetBuildData) => void;
  onSwitchToCompleto: () => void;
}

const VALIDEZ_CHIPS = ['7 días', '15 días', '30 días', 'A convenir'];
const PAGO_CHIPS = [
  'Efectivo / Transferencia',
  'Al finalizar el trabajo',
  '50% seña y 50% al terminar'
];

export const PresupuestoBasicoForm: React.FC<PresupuestoBasicoFormProps> = ({
  currentUser,
  proNombre,
  setProNombre,
  proTelefono,
  setProTelefono,
  proRubro,
  setProRubro,
  clienteNombre,
  setClienteNombre,
  clienteTelefono,
  setClienteTelefono,
  tituloTrabajo,
  setTituloTrabajo,
  descripcionTrabajo,
  setDescripcionTrabajo,
  montoTotal,
  setMontoTotal,
  montoManoObra,
  setMontoManoObra,
  montoMateriales,
  setMontoMateriales,
  montoSena,
  setMontoSena,
  formaPago,
  setFormaPago,
  onRequestAuth,
  onSwitchToCompleto
}) => {
  // Opcionales ocultos por defecto para mantener la vista ultra simple
  const [useItemsBreakdown, setUseItemsBreakdown] = useState(false);
  const [items, setItems] = useState<BasicBudgetItem[]>([
    { id: 'bi-1', concepto: '', precio: '' },
    { id: 'bi-2', concepto: '', precio: '' }
  ]);
  const [useMoMatBreakdown, setUseMoMatBreakdown] = useState(false);
  const [showSenaYNota, setShowSenaYNota] = useState(Boolean(montoSena || descripcionTrabajo));
  const [showProEditor, setShowProEditor] = useState(!proNombre);
  const [validezDias, setValidezDias] = useState('15 días');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const garantiaDias = currentUser?.profesionalInfo?.garantiaVecinal?.activa
    ? currentUser.profesionalInfo.garantiaVecinal.dias
    : undefined;

  const computedTotal = useMemo(() => {
    if (useItemsBreakdown) {
      const sum = items.reduce((acc, it) => acc + parseMoney(it.precio), 0);
      if (sum > 0) return sum;
    }
    if (useMoMatBreakdown) {
      const mo = parseMoney(montoManoObra);
      const mat = parseMoney(montoMateriales);
      if (mo + mat > 0) return mo + mat;
    }
    return parseMoney(montoTotal);
  }, [useItemsBreakdown, items, useMoMatBreakdown, montoManoObra, montoMateriales, montoTotal]);

  const numSena = parseMoney(montoSena);
  const numSaldo = Math.max(0, computedTotal - numSena);

  const handleUpdateItem = (id: string, field: 'concepto' | 'precio', value: string) => {
    setItems(prev => {
      const next = prev.map(it => (it.id === id ? { ...it, [field]: value } : it));
      const sum = next.reduce((acc, it) => acc + parseMoney(it.precio), 0);
      if (sum > 0) setMontoTotal(String(sum));
      return next;
    });
  };

  const handleAddItem = () => {
    setItems(prev => [...prev, { id: `bi-${Date.now()}`, concepto: '', precio: '' }]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(prev => {
      const next = prev.filter(it => it.id !== id);
      const sum = next.reduce((acc, it) => acc + parseMoney(it.precio), 0);
      if (sum > 0) setMontoTotal(String(sum));
      return next.length > 0 ? next : [{ id: `bi-${Date.now()}`, concepto: '', precio: '' }];
    });
  };

  const handleToggleMoMat = () => {
    const next = !useMoMatBreakdown;
    setUseMoMatBreakdown(next);
    if (next) setUseItemsBreakdown(false);
  };

  const handleToggleItems = () => {
    const next = !useItemsBreakdown;
    setUseItemsBreakdown(next);
    if (next) setUseMoMatBreakdown(false);
  };

  const buildPayload = (): BasicBudgetBuildData => ({
    proNombre: proNombre.trim(),
    proTelefono: proTelefono.trim(),
    proRubro: proRubro.trim(),
    clienteNombre: clienteNombre.trim(),
    clienteTelefono: clienteTelefono.trim(),
    tituloTrabajo: tituloTrabajo.trim(),
    descripcionTrabajo: descripcionTrabajo.trim(),
    items,
    useItemsBreakdown,
    useMoMatBreakdown,
    montoManoObra: parseMoney(montoManoObra),
    montoMateriales: parseMoney(montoMateriales),
    montoTotal: computedTotal,
    montoSena: numSena,
    formaPago,
    validezDias,
    garantiaDias
  });

  const validateMinimal = (): boolean => {
    if (!tituloTrabajo.trim() && !items.some(i => i.concepto.trim())) {
      setValidationError('Escribí brevemente qué trabajo vas a presupuestar (ej: "Cambio de térmica y disyuntor").');
      return false;
    }
    if (computedTotal <= 0) {
      setValidationError('Ingresá el precio total del trabajo para generar el presupuesto.');
      return false;
    }
    setValidationError(null);
    return true;
  };

  const handleDownloadPdf = () => {
    if (!validateMinimal()) return;
    const payload = buildPayload();

    if (!currentUser) {
      onRequestAuth('basic-pdf', payload);
      return;
    }

    const { doc, cleanFileName } = buildBasicBudgetPdf(payload);
    doc.save(cleanFileName);
    persistBasicBudgetToHistory(payload);
    setFeedback('✅ Presupuesto simple descargado en PDF y guardado en tu cuenta.');
    setTimeout(() => setFeedback(null), 4500);
  };

  const handleShareWhatsApp = async () => {
    if (!validateMinimal()) return;
    const payload = buildPayload();

    if (!currentUser) {
      onRequestAuth('basic-whatsapp', payload);
      return;
    }

    const { doc, cleanFileName } = buildBasicBudgetPdf(payload);
    persistBasicBudgetToHistory(payload);

    try {
      doc.save(cleanFileName);
    } catch {
      // ignore local download fallback error
    }

    const text = buildBasicWhatsAppText(payload, cleanFileName);

    try {
      const pdfBlob = doc.output('blob');
      const pdfFile = new File([pdfBlob], cleanFileName, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: cleanFileName,
          text
        });
        setFeedback('✅ Presupuesto simple enviado y guardado en tu historial.');
        setTimeout(() => setFeedback(null), 5000);
        return;
      }
    } catch {
      // fallback a wa.me
    }

    const cleanPhone = clienteTelefono.replace(/\D/g, '');
    const waUrl = cleanPhone
      ? `https://wa.me/549${cleanPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');

    setFeedback(`✅ PDF descargado (${cleanFileName}) y WhatsApp listo para enviar.`);
    setTimeout(() => setFeedback(null), 5500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COLUMNA IZQUIERDA: FORMULARIO SÚPER SIMPLE (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-50 to-teal-50/70 dark:from-emerald-950/50 dark:to-teal-950/30 border-b border-emerald-200/70 dark:border-emerald-900/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                <Zap size={16} />
              </div>
              <div>
                <h2 className="text-sm font-black text-emerald-950 dark:text-emerald-200 leading-tight">
                  Presupuesto Básico (Exprés)
                </h2>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  Completá solo lo esencial y envialo en 30 segundos
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black text-emerald-700 dark:text-emerald-300 shrink-0">
              1 sola pantalla
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* 1. TRABAJO Y PRECIO */}
            <div className="space-y-4">
              <div>
                <label htmlFor="basic-titulo" className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                  1. ¿Qué trabajo vas a hacer? *
                </label>
                <input
                  id="basic-titulo"
                  type="text"
                  value={tituloTrabajo}
                  onChange={(e) => {
                    setTituloTrabajo(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Ej: Cambio de canilla monocomando y flexibles en cocina"
                  className="w-full px-4 py-3 text-sm font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* PRECIO TOTAL PRINCIPAL */}
              <div>
                <label htmlFor="basic-total" className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                  2. ¿Cuánto sale en total? ($) *
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-black text-emerald-600 dark:text-emerald-400">
                    $
                  </span>
                  <input
                    id="basic-total"
                    type="number"
                    inputMode="numeric"
                    value={useItemsBreakdown || useMoMatBreakdown ? (computedTotal > 0 ? String(computedTotal) : '') : montoTotal}
                    readOnly={useItemsBreakdown || useMoMatBreakdown}
                    onChange={(e) => {
                      setMontoTotal(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Ej: 45000"
                    className={`w-full pl-9 pr-4 py-3.5 text-xl font-black rounded-2xl border focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                      useItemsBreakdown || useMoMatBreakdown
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
                    }`}
                  />
                </div>

                {/* Chips opcionales para ampliar solo si hace falta */}
                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={handleToggleItems}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      useItemsBreakdown
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    <ListPlus size={13} />
                    <span>{useItemsBreakdown ? 'Ocultar lista de ítems' : '+ Detallar ítems'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMoMat}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      useMoMatBreakdown
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <DollarSign size={13} />
                    <span>{useMoMatBreakdown ? 'Ocultar M.O. / Materiales' : '+ Separar M.O. y Materiales'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSenaYNota(v => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                      showSenaYNota
                        ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                    }`}
                  >
                    <Edit3 size={12} />
                    <span>{showSenaYNota ? 'Ocultar seña / nota' : '+ Seña o aclaración'}</span>
                  </button>
                </div>
              </div>

              {/* OPCIONAL A: Lista ultra simple de ítems */}
              {useItemsBreakdown && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 space-y-2.5 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      Ítems rápidos (se suman solos)
                    </span>
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <Plus size={12} /> Agregar línea
                    </button>
                  </div>
                  {items.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.concepto}
                        onChange={(e) => handleUpdateItem(item.id, 'concepto', e.target.value)}
                        placeholder={`Ej: Concepto ${idx + 1}`}
                        className="flex-1 min-w-0 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                      <input
                        type="number"
                        inputMode="numeric"
                        value={item.precio}
                        onChange={(e) => handleUpdateItem(item.id, 'precio', e.target.value)}
                        placeholder="$ Precio"
                        className="w-28 px-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label="Eliminar ítem"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* OPCIONAL B: Separar Mano de Obra y Materiales */}
              {useMoMatBreakdown && (
                <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/60 grid grid-cols-2 gap-3 animate-in fade-in">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                      Mano de Obra ($)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={montoManoObra}
                      onChange={(e) => {
                        setMontoManoObra(e.target.value);
                        const sum = parseMoney(e.target.value) + parseMoney(montoMateriales);
                        setMontoTotal(sum > 0 ? String(sum) : '');
                      }}
                      placeholder="0"
                      className="w-full px-3 py-2 text-sm font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                      Materiales ($)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={montoMateriales}
                      onChange={(e) => {
                        setMontoMateriales(e.target.value);
                        const sum = parseMoney(montoManoObra) + parseMoney(e.target.value);
                        setMontoTotal(sum > 0 ? String(sum) : '');
                      }}
                      placeholder="0"
                      className="w-full px-3 py-2 text-sm font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* OPCIONAL C: Seña y nota breve */}
              {showSenaYNota && (
                <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-3 animate-in fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                      Seña para reservar/materiales ($) — opcional
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[30, 50].map(pct => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            if (computedTotal > 0) setMontoSena(String(Math.round((computedTotal * pct) / 100)));
                          }}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[10px] font-black text-amber-800 dark:text-amber-300 hover:bg-amber-100 cursor-pointer"
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={montoSena}
                    onChange={(e) => setMontoSena(e.target.value)}
                    placeholder="Ej: 15000 (dejar vacío si no pedís seña)"
                    className="w-full px-3 py-2 text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                      Nota breve / aclaración (opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={descripcionTrabajo}
                      onChange={(e) => setDescripcionTrabajo(e.target.value)}
                      placeholder="Ej: Incluye limpieza al terminar. No incluye repuestos extra si hiciera falta."
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none resize-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 2. CLIENTE (Solo 2 campos opcionales) */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <User size={14} className="text-indigo-500" />
                  3. ¿Para quién es? <span className="font-normal text-slate-400">(opcional)</span>
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  placeholder="Nombre del cliente (ej: Marta)"
                  className="w-full px-3.5 py-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
                <div className="relative">
                  <Phone size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                    placeholder="WhatsApp cliente (ej: 2914556677)"
                    className="w-full pl-8 pr-3.5 py-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 3. CONDICIONES RÁPIDAS (Validez + Pago en chips) */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-[11px] font-black text-slate-600 dark:text-slate-300 flex items-center gap-1 mb-1.5">
                  <Clock size={12} className="text-slate-400" /> Validez del precio
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {VALIDEZ_CHIPS.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setValidezDias(v)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        validezDias === v
                          ? 'bg-[#0f245c] text-white border-[#0f245c]'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-black text-slate-600 dark:text-slate-300 flex items-center gap-1 mb-1.5">
                  <CreditCard size={12} className="text-slate-400" /> Forma de pago
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PAGO_CHIPS.map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setFormaPago(p)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        formaPago === p
                          ? 'bg-[#0f245c] text-white border-[#0f245c]'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. TUS DATOS (Colapsable si ya viene cargado del perfil) */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowProEditor(v => !v)}
                className="w-full flex items-center justify-between text-left px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Tus datos en el comprobante
                  </span>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                    {proNombre || 'Completá tu nombre'} {proRubro ? `• ${proRubro}` : ''} {proTelefono ? `• ${proTelefono}` : ''}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0 ml-2">
                  {showProEditor ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  <span>{showProEditor ? 'Listo' : 'Editar'}</span>
                </span>
              </button>

              {showProEditor && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-in fade-in">
                  <input
                    type="text"
                    value={proNombre}
                    onChange={(e) => setProNombre(e.target.value)}
                    placeholder="Tu nombre / empresa"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <select
                    value={proRubro}
                    onChange={(e) => setProRubro(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="">Tu oficio / rubro...</option>
                    {PROFESSIONS.map(p => (
                      <option key={p.name} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    value={proTelefono}
                    onChange={(e) => setProTelefono(e.target.value)}
                    placeholder="Tu WhatsApp"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Errores o feedback */}
            {validationError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                {validationError}
              </div>
            )}

            {feedback && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            {!currentUser && (
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Lock size={14} className="text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Al descargar o enviar te pediremos ingresar gratis para guardar el comprobante en tu cuenta sin perder lo que cargaste.
                </span>
              </div>
            )}

            {/* BOTONES PRINCIPALES */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <Share2 size={16} />
                <span>Enviar por WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#0f245c] to-indigo-700 hover:from-blue-900 hover:to-indigo-600 text-white font-black text-sm shadow-md shadow-indigo-900/20 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <Download size={16} />
                <span>Descargar PDF Simple</span>
              </button>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: VISTA PREVIA EN VIVO DEL COMPROBANTE (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
            <div className="bg-[#0f245c] px-5 py-4 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 block">
                  Vista previa en vivo
                </span>
                <h3 className="text-base font-black tracking-tight">PRESUPUESTO</h3>
              </div>
              <div className="text-right text-[11px] text-blue-200">
                <div className="font-bold text-white">{new Date().toLocaleDateString('es-AR')}</div>
                <div>Válido {validezDias}</div>
              </div>
            </div>
            <div className="h-1 bg-emerald-500" />

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/70">
                <div>
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                    Profesional
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white block truncate">
                    {proNombre || 'Tu nombre'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {proRubro || 'Oficio'}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 block">
                    Para
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white block truncate">
                    {clienteNombre || 'Cliente'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {clienteTelefono || 'Bahía Blanca'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">
                  Trabajo
                </span>
                <p className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                  {tituloTrabajo || 'Escribí el trabajo a presupuestar...'}
                </p>
                {descripcionTrabajo.trim() && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {descripcionTrabajo}
                  </p>
                )}
              </div>

              {useItemsBreakdown && items.some(i => i.concepto.trim() || parseMoney(i.precio) > 0) && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {items
                    .filter(i => i.concepto.trim() || parseMoney(i.precio) > 0)
                    .map((it, idx) => (
                      <div key={it.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-600 dark:text-slate-300 truncate">
                          {idx + 1}. {it.concepto || 'Concepto'}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white shrink-0">
                          {parseMoney(it.precio) > 0 ? `$${parseMoney(it.precio).toLocaleString('es-AR')}` : 'Incluido'}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              {useMoMatBreakdown && (parseMoney(montoManoObra) > 0 || parseMoney(montoMateriales) > 0) && (
                <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Mano de obra</span>
                    <span className="font-bold">${parseMoney(montoManoObra).toLocaleString('es-AR')}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Materiales</span>
                    <span className="font-bold">${parseMoney(montoMateriales).toLocaleString('es-AR')}</span>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-[#0f245c] text-white space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-blue-200">
                    Total Presupuestado
                  </span>
                  <span className="text-2xl font-black tracking-tight">
                    ${computedTotal.toLocaleString('es-AR')}
                  </span>
                </div>
                <div className="text-[11px] text-blue-200 flex items-center justify-between">
                  <span>{formaPago}</span>
                  {numSena > 0 && (
                    <span className="text-emerald-300 font-bold">
                      Seña ${numSena.toLocaleString('es-AR')} • Saldo ${numSaldo.toLocaleString('es-AR')}
                    </span>
                  )}
                </div>
              </div>

              {garantiaDias && garantiaDias > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px] font-bold flex items-center gap-2">
                  <Award size={14} className="text-amber-500 shrink-0" />
                  <span>Incluye Garantía Vecinal escrita de {garantiaDias} días</span>
                </div>
              )}
            </div>
          </div>

          {/* Acceso directo por si quiere pasarse al completo */}
          <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/60 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                <FileText size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                ¿Es una obra más grande?
              </span>
              <p className="text-[11px] text-indigo-800/80 dark:text-indigo-300 mt-0.5">
                Pasate al Modelo Completo con 4 pasos, dictado por voz IA y firmas sin perder tus datos.
              </p>
            </div>
            <button
              type="button"
              onClick={onSwitchToCompleto}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] hover:bg-indigo-600 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <span>Completo</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
