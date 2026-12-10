import React, { useState, useEffect, useRef } from 'react';
import { Bell, Camera, Sparkles, CheckCircle2, AlertCircle, Star, Zap } from 'lucide-react';
import { collection, query, where, orderBy, onSnapshot, updateDoc, doc, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { fcmService, FcmStatus } from '../services/fcmService';
import { triggerNotificationPermissionPrompt } from './NotificationPermissionModal';
import { triggerReviewReminderModal } from './ReviewReminderModal';

export const NotificationsDropdown: React.FC = () => {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [fcmStatus, setFcmStatus] = useState<FcmStatus | null>(null);
  const [activatingPush, setActivatingPush] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fcmService.getStatus().then(setFcmStatus);
  }, [currentUser, isOpen]);

  const handleEnablePush = async () => {
    if (!currentUser) return;
    setActivatingPush(true);
    try {
      const res = await fcmService.requestPermissionAndGetToken(currentUser.uid);
      const st = await fcmService.getStatus();
      setFcmStatus(st);
      if (res.success) {
        await fcmService.triggerTestNotification();
      }
    } finally {
      setActivatingPush(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, 'notificaciones'),
      where('userId', '==', currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let notifs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      
      // Sort client-side to avoid composite index requirement
      notifs.sort((a, b) => {
        const timeA = a.fecha?.toMillis ? a.fecha.toMillis() : 0;
        const timeB = b.fecha?.toMillis ? b.fecha.toMillis() : 0;
        return timeB - timeA;
      });
      
      // Limit to 10 most recent
      notifs = notifs.slice(0, 10);
      
      setNotifications(notifs);
      setUnreadCount(notifs.filter((n: any) => !n.leida).length);
    }, (error) => {
      console.error("Error fetching notifications:", error);
      if (error.message.includes('requires an index')) {
        console.warn("Please create the required Firestore index for notifications.");
      }
    });

    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const markAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notificaciones', id), { leida: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadNotifs = notifications.filter(n => !n.leida);
      for (const notif of unreadNotifs) {
        await updateDoc(doc(db, 'notificaciones', notif.id), { leida: true });
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  if (!currentUser) return null;

  const ariaLabelText = unreadCount > 0
    ? `Notificaciones (${unreadCount} sin leer)`
    : 'Notificaciones';

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={ariaLabelText}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="p-2 text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400 relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
        title="Notificaciones"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="Lista de notificaciones"
          className="fixed inset-x-4 top-20 sm:absolute sm:inset-auto sm:right-0 sm:mt-2 w-auto sm:w-96 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden z-[100] animate-in fade-in zoom-in-95 duration-200"
        >
          <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
            <div className="flex items-center gap-2">
              <Bell size={18} className="text-indigo-600" />
              <h3 className="font-bold text-gray-900 dark:text-white">Notificaciones</h3>
            </div>
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors"
              >
                Limpiar todas
              </button>
            )}
          </div>

          {/* FCM Push Notifications Toggle Banner */}
          <div className="p-3 bg-gradient-to-r from-indigo-900 to-slate-900 border-b border-indigo-500/30 text-white flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${fcmStatus?.isEnabled ? 'bg-emerald-400 ring-2 ring-emerald-400/30' : 'bg-amber-400 animate-pulse'}`} />
              <div className="min-w-0">
                <span className="font-bold block text-white truncate text-[11px]">
                  {fcmStatus?.isEnabled ? 'Alertas en Pantalla Activas' : 'Recibí Alertas de Trabajos'}
                </span>
                <span className="text-[10px] text-indigo-200 block truncate">
                  {fcmStatus?.isEnabled ? 'Recibirás avisos en tiempo real' : 'Enterate al instante de pedidos y mensajes'}
                </span>
              </div>
            </div>
            {!fcmStatus?.isEnabled ? (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  triggerNotificationPermissionPrompt();
                }}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                Activar
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEnablePush}
                disabled={activatingPush}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-600/80 hover:bg-indigo-500 text-white font-bold text-[11px] border border-indigo-400/30 transition-all cursor-pointer"
                title="Prueba una notificación en tu pantalla"
              >
                {activatingPush ? 'Probando...' : 'Probar'}
              </button>
            )}
          </div>
          
          <div className="max-h-[70vh] sm:max-h-96 overflow-y-auto custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="p-12 text-center">
                <div className="bg-gray-100 dark:bg-gray-700 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Bell size={24} className="text-gray-400" />
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">No tienes notificaciones aún</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className={`p-4 border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer relative ${!notif.leida ? 'bg-indigo-50/30 dark:bg-indigo-900/10' : ''}`}
                  onClick={() => {
                    if (!notif.leida) markAsRead(notif.id);
                  }}
                >
                  <div className="flex gap-3">
                    <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${!notif.leida ? 'bg-indigo-600' : 'bg-transparent'}`} />
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className={`text-sm font-bold leading-tight ${!notif.leida ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>
                          {notif.titulo}
                        </h4>
                        <span className="text-[10px] text-gray-400 font-medium ml-2 whitespace-nowrap">
                          {notif.fecha?.toDate ? new Date(notif.fecha.toDate()).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p className={`text-xs leading-relaxed mb-2 ${!notif.leida ? 'text-gray-700 dark:text-gray-300' : 'text-gray-500 dark:text-gray-500'}`}>
                        {notif.mensaje}
                      </p>
                      {notif.tipo === 'nueva_solicitud' && (
                        <Link 
                          to="/dashboard-profesional" 
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-700 transition-colors"
                        >
                          Ver solicitud →
                        </Link>
                      )}
                      {(notif.tipo === 'nueva_oferta_trabajo' || notif.tipo === 'nuevo_presupuesto') && (
                        <Link 
                          to="/trabajos" 
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-700 transition-colors"
                        >
                          Ver presupuestos recibidos →
                        </Link>
                      )}
                      {notif.tipo === 'estado_oferta_actualizado' && (
                        <Link 
                          to="/dashboard-profesional" 
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-700 transition-colors"
                        >
                          Ver mis presupuestos →
                        </Link>
                      )}
                      {notif.tipo === 'nuevo_trabajo_publicado' && (
                        <Link 
                          to="/trabajos" 
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-700 transition-colors"
                        >
                          Ver trabajo y cotizar →
                        </Link>
                      )}
                      {notif.tipo === 'alerta_vip_nuevo_trabajo' && (
                        <Link 
                          to={`/trabajos?jobId=${notif.referenciaId || notif.metadata?.trabajoId || ''}&cotizar=true`}
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1.5 text-[11px] text-amber-900 dark:text-amber-200 font-black bg-gradient-to-r from-amber-400/25 to-yellow-400/25 px-2.5 py-1.5 rounded-lg border border-amber-400/50 hover:bg-amber-400/30 transition-all shadow-xs"
                        >
                          <Zap size={13} className="text-amber-500 fill-amber-500" />
                          <span>Cotizar con prioridad VIP (15 min antes) →</span>
                        </Link>
                      )}
                      {notif.tipo === 'recordatorio_calificacion_5d' && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            triggerReviewReminderModal({
                              profesionalId: notif.metadata?.profesionalId,
                              profesionalNombre: notif.metadata?.profesionalNombre,
                              rubro: notif.metadata?.rubro,
                              clienteTelefono: notif.metadata?.clienteTelefono
                            });
                          }}
                          className="inline-flex items-center gap-1.5 text-[11px] text-amber-800 dark:text-amber-300 font-bold bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 transition-colors shadow-2xs cursor-pointer"
                        >
                          <Star size={13} className="fill-amber-400 text-amber-500" />
                          <span>Calificar atención del profesional ahora →</span>
                        </button>
                      )}
                      {notif.tipo === 'incentivo_fotos' && (
                        <Link 
                          to="/dashboard-profesional?tab=perfil&section=portafolio" 
                          onClick={() => setIsOpen(false)}
                          className="inline-flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-700 transition-colors bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800/80"
                        >
                          <Camera size={13} />
                          Cargar al menos 2 fotos ahora →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          {notifications.length > 0 && (
            <div className="p-3 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700 text-center">
              <button className="text-[11px] font-bold text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 uppercase tracking-widest">
                Ver historial completo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
