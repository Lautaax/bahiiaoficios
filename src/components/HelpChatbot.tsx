import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, X, MessageSquare, Construction, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const SYSTEM_INSTRUCTION = `Eres el asistente de ayuda de "Bahía Oficios", portal comunitario de profesionales en Bahía Blanca, Argentina.`;

interface Message {
  role: 'user' | 'model';
  text: string;
}

function getLocalHelpResponse(query: string): string {
  const q = query.toLowerCase();
  if (q.includes('precio') || q.includes('costo') || q.includes('mano de obra') || q.includes('cuanto')) {
    return 'Podés calcular costos estimativos de mano de obra para Bahía Blanca en la "Calculadora de Costos" del menú Herramientas.';
  }
  if (q.includes('presupuesto') || q.includes('cotiz')) {
    return 'Podés pedir presupuestos sin cargo desde "Trabajos Solicitados" o utilizar "Presupuestar Online" en tu perfil.';
  }
  if (q.includes('registro') || q.includes('cuenta') || q.includes('anotar')) {
    return 'Registrarse en Bahía Oficios es 100% gratuito tanto para clientes como para trabajadores. Podés hacerlo desde el botón "Ingresar / Registrarme".';
  }
  if (q.includes('vip') || q.includes('destac')) {
    return 'La membresía VIP permite a los profesionales figurar en los primeros puestos del directorio con la insignia dorada VIP.';
  }
  if (q.includes('verific') || q.includes('dni') || q.includes('matricul')) {
    return 'Para verificar tu cuenta profesional, subí una foto de tu DNI o matrícula en la sección Mi Perfil > Verificación.';
  }
  if (q.includes('techo') || q.includes('viento') || q.includes('salinidad') || q.includes('tosca') || q.includes('white')) {
    return 'Para consultas técnicas sobre arquitectura bahiense (vientos pampero, salinidad en Ing. White o tipos de tosca), visitá el nuevo "Foro Técnico entre Oficios".';
  }
  return 'En Bahía Oficios podés encontrar profesionales verificados, solicitar cotizaciones directas por WhatsApp y consultar herramientas gratuitas de obra. ¿Querés información sobre algún oficio en particular?';
}

export const HelpChatbot: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: '¡Hola! Soy el asistente de orientación de Bahía Oficios. ¿En qué puedo ayudarte hoy sobre la plataforma o los servicios?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/help-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, history: messages })
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.reply) {
          setMessages(prev => [...prev, { role: 'model', text: data.reply }]);
          return;
        }
      }

      // Local smart guidance fallback
      const fallbackReply = getLocalHelpResponse(userMessage);
      setMessages(prev => [...prev, { role: 'model', text: fallbackReply }]);
    } catch {
      const fallbackReply = getLocalHelpResponse(userMessage);
      setMessages(prev => [...prev, { role: 'model', text: fallbackReply }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 w-[350px] sm:w-[400px] h-[500px] flex flex-col overflow-hidden mb-4"
          >
            {/* Header */}
            <div className="bg-indigo-600 p-4 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="bg-white/20 p-1.5 rounded-lg">
                  <Bot size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Asistente Virtual</h3>
                  <p className="text-[10px] opacity-80">Bahia Oficios AI</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Cerrar chat de asistencia"
                title="Cerrar chat"
                className="hover:bg-white/20 p-1 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-white"
              >
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`flex gap-2 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${m.role === 'user' ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {m.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    </div>
                    <div className={`p-3 rounded-2xl text-sm ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-tl-none'}`}>
                      {m.text}
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="flex gap-2 max-w-[85%]">
                    <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                      <Bot size={16} className="text-gray-600 dark:text-gray-300" />
                    </div>
                    <div className="p-3 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin text-indigo-600" />
                      <span className="text-xs text-gray-500">Pensando...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggestions */}
            {messages.length === 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-2">
                <button 
                  onClick={() => setInput('¿Cómo funciona la plataforma?')}
                  className="text-[10px] bg-gray-100 dark:bg-gray-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full border border-gray-200 dark:border-gray-600 transition-colors"
                >
                  ¿Cómo funciona?
                </button>
                <button 
                  onClick={() => setInput('Tips para pintar una pared')}
                  className="text-[10px] bg-gray-100 dark:bg-gray-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full border border-gray-200 dark:border-gray-600 transition-colors"
                >
                  Tips de pintura
                </button>
                <button 
                  onClick={() => setInput('¿Cómo ser profesional verificado?')}
                  className="text-[10px] bg-gray-100 dark:bg-gray-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full border border-gray-200 dark:border-gray-600 transition-colors"
                >
                  Verificación
                </button>
              </div>
            )}

            {/* Input */}
            <div className="p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Escribe tu consulta..."
                  className="flex-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  aria-label="Enviar mensaje"
                  title="Enviar mensaje"
                  className="bg-indigo-600 text-white p-2 rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Cerrar asistente virtual" : "Abrir asistente virtual de ayuda"}
        aria-expanded={isOpen}
        title={isOpen ? "Cerrar asistente virtual" : "Abrir asistente virtual"}
        className={`p-4 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isOpen ? 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-white' : 'bg-indigo-600 text-white'}`}
      >
        {isOpen ? <X size={24} /> : (
          <>
            <Bot size={24} />
            <span className="font-bold text-sm hidden sm:inline">¿Necesitas ayuda?</span>
          </>
        )}
      </button>
    </div>
  );
};
