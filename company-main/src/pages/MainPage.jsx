import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import RichTextContent from '../components/RichTextContent';
import { useStrapiData } from '../hooks/useStrapiData';
import { useIncrementalList } from '../hooks/useIncrementalList';
import { useLocale } from '../hooks/useLocale';
import { useTheme } from '../contexts/ThemeContext.jsx';
import { getHomePage, getChatWidget, submitLeadForm } from '../lib/api';
import { formatLocalizedDate } from '../lib/dateLocale';
import { getLeadDirectionOptions } from '../lib/leadDirections';
import { getStrapiMedia } from '../lib/media';
import {
  X, ArrowRight,
  MessageSquare,
  Award, Sparkles, MapPin, Phone, Mail, Calendar, User, Clock,
  Quote, CheckCircle2,
} from 'lucide-react';
import mapImageLight from '../assets/map_dark_clean.svg';
import mapImageLightMarked from '../assets/map_dark_marked.svg';
import mapImageDark from '../assets/map_clean.svg';
import mapImageDarkMarked from '../assets/map_marked.svg';

const Ribbon = () => (
  <div className="absolute -top-1 right-4 z-10 filter drop-shadow-md">
    <div className="w-8 h-10 bg-gradient-to-b from-yellow-400 to-yellow-600 flex items-end justify-center pb-1 clip-path-ribbon">
      <Award size={16} className="text-white mb-2" />
    </div>
    <style>{`.clip-path-ribbon { clip-path: polygon(0% 0%, 100% 0%, 100% 100%, 50% 80%, 0% 100%); }`}</style>
  </div>
);

const SectionDivider = ({ theme }) => (
  <div className="w-full">
    <div className={`h-px bg-gradient-to-r from-transparent ${theme === 'dark' ? 'via-white/10' : 'via-[#324752]/10'} to-transparent`} />
  </div>
);

const getErrorCode = (error) => {
  if (!(error instanceof Error)) return 500;
  const match = error.message.match(/\b(\d{3})\b/);
  return match ? Number(match[1]) : 500;
};




// --- MAP SECTION: Sticky scroll -> horizontal wipe + regional zoom ---
const MapSection = ({ theme, themeStyles, geoHeading, geoSubheading }) => {
  const containerRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false));

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isMobile) {
      setProgress(1);
      return undefined;
    }

    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const rect = container.getBoundingClientRect();
      const containerHeight = container.offsetHeight;
      const viewportHeight = window.innerHeight;
      const scrollableDistance = containerHeight - viewportHeight;
      if (scrollableDistance <= 0) return;
      const scrolled = -rect.top;
      const p = Math.max(0, Math.min(1, scrolled / scrollableDistance));
      setProgress(p);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isMobile]);

  const wipeProgress = Math.max(0, Math.min(1, progress / 0.85));
  const easedWipe = wipeProgress < 0.5
    ? 4 * wipeProgress * wipeProgress * wipeProgress
    : 1 - Math.pow(-2 * wipeProgress + 2, 3) / 2;
  const clipPercent = easedWipe * 100;
  const edgeX = clipPercent;

  const zoomMax = 3.2;
  const targetX = 0.56;
  const targetY = 0.471;
  const zoomProgress = Math.max(0, Math.min(1, (progress - 0.2) / 0.65));
  const easedZoom = zoomProgress < 0.5
    ? 2 * zoomProgress * zoomProgress
    : 1 - Math.pow(-2 * zoomProgress + 2, 2) / 2;
  const zoomScale = 1 + (zoomMax - 1) * easedZoom;
  const zoomLeft = easedZoom * (0.5 - targetX * zoomMax) * 100;
  const zoomTop = easedZoom * (0.5 - targetY * zoomMax) * 100;

  const countryLabels = [
    { id: 'MD', name: 'Moldova',    dotX: 554.5, dotY: 314.0, labelDx: -18, labelDy: -7,  xPct: 52 },
    { id: 'UA', name: 'Ukraine',    dotX: 562.3, dotY: 307.5, labelDx:  12, labelDy: -7,  xPct: 54 },
    { id: 'GE', name: 'Georgia',    dotX: 596.5, dotY: 332.3, labelDx: -16, labelDy: 14,  xPct: 57 },
    { id: 'AZ', name: 'Azerbaijan', dotX: 608.4, dotY: 340.3, labelDx:   6, labelDy:  18, xPct: 59 },
    { id: 'UZ', name: 'Uzbekistan', dotX: 656.1, dotY: 335.4, labelDx:   8, labelDy:  -9, xPct: 64 },
    { id: 'KZ', name: 'Kazakhstan', dotX: 662.8, dotY: 307.5, labelDx:   0, labelDy: -9,  xPct: 65 },
  ];

  if (isMobile) {
    return (
      <section className={`py-16 ${theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]'}`}>
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-6 px-2">
            <h2 className={`text-2xl sm:text-3xl font-bold mb-2 ${themeStyles.text}`}>{geoHeading}</h2>
            <p className={`text-sm sm:text-base ${themeStyles.textMuted}`}>{geoSubheading}</p>
          </div>

          <div className={`rounded-3xl border overflow-hidden p-4 sm:p-6 ${theme === 'dark' ? 'bg-black/20 border-white/10' : 'bg-white border-gray-200'}`}>
            <div className="relative w-full min-h-[260px] h-[42vh] max-h-[360px] overflow-hidden rounded-2xl">
              <img
                src={theme === 'dark' ? mapImageDarkMarked : mapImageLightMarked}
                alt="Company geography map"
                className="w-full h-full object-contain"
                draggable={false}
              />
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {countryLabels.map((label) => (
                <span
                  key={label.id}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold ${theme === 'dark' ? 'bg-white/5 text-[#EFF0F1] border border-white/10' : 'bg-[#EFF0F1] text-[#324752] border border-gray-200'}`}
                >
                  {label.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div ref={containerRef} className="relative" style={{ height: '200vh' }}>
      <div
        className={`sticky top-0 h-screen flex flex-col items-center justify-center overflow-hidden ${theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]'}`}
      >
        <div className="text-center mb-4 px-6">
          <h2 className={`text-3xl font-bold mb-2 ${themeStyles.text}`}>{geoHeading}</h2>
          <p className={themeStyles.textMuted}>{geoSubheading}</p>
        </div>

        <div className="relative w-full max-w-6xl px-4 overflow-hidden" style={{ height: '55vh' }}>
          <div
            style={{
              position: 'absolute',
              width: `${zoomScale * 100}%`,
              height: `${zoomScale * 100}%`,
              left: `${zoomLeft}%`,
              top: `${zoomTop}%`,
            }}
          >
            <img
              src={theme === 'dark' ? mapImageDark : mapImageLight}
              alt="World Map"
              className="w-full h-full object-contain absolute inset-0"
              draggable={false}
            />

            <img
              src={theme === 'dark' ? mapImageDarkMarked : mapImageLightMarked}
              alt="World Map Regions"
              className="w-full h-full object-contain absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - clipPercent}% 0 0)` }}
              draggable={false}
            />

            {clipPercent > 0 && clipPercent < 99 && (
              <div
                className="absolute top-0 bottom-0 pointer-events-none"
                style={{
                  left: `${edgeX}%`,
                  width: '2px',
                  transform: 'translateX(-1px)',
                  background: 'linear-gradient(to bottom, transparent, #00EAEA, transparent)',
                  boxShadow: '0 0 20px 4px rgba(0,234,234,0.3), 0 0 60px 8px rgba(0,234,234,0.1)',
                  opacity: Math.min(1, clipPercent / 10) * Math.min(1, (100 - clipPercent) / 10),
                }}
              />
            )}

            <svg
              viewBox="0 0 1009.6727 665.96301"
              preserveAspectRatio="xMidYMid meet"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {countryLabels.map((label) => {
                const labelOpacity = Math.max(0, Math.min(1, (clipPercent - label.xPct) / 6));
                const tx = label.dotX + label.labelDx;
                const ty = label.dotY + label.labelDy;
                return (
                  <g key={label.id} opacity={labelOpacity}>
                    <line
                      x1={label.dotX}
                      y1={label.dotY}
                      x2={tx}
                      y2={ty}
                      stroke="#192429"
                      strokeWidth="0.5"
                      strokeOpacity="0.6"
                    />
                    <circle cx={label.dotX} cy={label.dotY} r="1.8" fill="#192429" />
                    <text
                      x={tx}
                      y={ty}
                      fontSize="7.5"
                      fill="#192429"
                      stroke="rgba(255,255,255,0.6)"
                      strokeWidth="0.8"
                      paintOrder="stroke fill"
                      textAnchor="middle"
                      fontFamily="Kanit, sans-serif"
                      fontWeight="700"
                      letterSpacing="0.4"
                    >
                      {label.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-20 h-0.5 rounded-full overflow-hidden bg-white/10">
          <div className="h-full bg-[#00EAEA] rounded-full" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
    </div>
  );
};

// --- AI CHAT COMPONENT (UPDATED FOR GEMINI 1.5/2.5 & SALES PERSONA) ---
export const CompanyChatWidget = ({ theme = 'light' }) => {
  const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || '';
  const { locale } = useLocale();
  const { data: cmsChatWidget } = useStrapiData(() => getChatWidget(locale), [locale]);

  const DEFAULT_GREETING = 'Здравствуйте! Я AI-консультант компании. Готов рассказать о цифровых решениях, управлении данными и защите инфраструктуры. Чем могу быть полезен?';
  const greetingText = cmsChatWidget?.greetingMessage || DEFAULT_GREETING;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: 'model', text: DEFAULT_GREETING }]);
  const [seenModelCount, setSeenModelCount] = useState(0);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => {
    try {
      const storageKey = 'company_chat_session_id';
      const existing = localStorage.getItem(storageKey);
      if (existing) return existing;

      const generated = `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(storageKey, generated);
      return generated;
    } catch {
      return `web-${Date.now()}`;
    }
  });
  const messagesEndRef = useRef(null);

  // Auto-open chat on load (only on desktop, not mobile)
  useEffect(() => {
    if (window.innerWidth < 768) return; // Не открывать авто на мобильных
    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const modelMessagesCount = messages.filter((msg) => msg.role === 'model').length;
  const hasUnreadModelMessages = modelMessagesCount > seenModelCount;

  useEffect(() => {
    if (isOpen) {
      setSeenModelCount(modelMessagesCount);
    }
  }, [isOpen, modelMessagesCount]);

  // Update greeting message when CMS data loads (only if user hasn't sent any message yet)
  useEffect(() => {
    if (cmsChatWidget?.greetingMessage) {
      setMessages(prev => {
        if (prev.length === 1 && prev[0].role === 'model') {
          return [{ role: 'model', text: cmsChatWidget.greetingMessage }];
        }
        return prev;
      });
    }
  }, [cmsChatWidget]);

  const suggestions = [
    cmsChatWidget?.suggestion1 || 'Что такое Informatica IDMC?',
    cmsChatWidget?.suggestion2 || 'Как защитить удаленку с Citrix?',
    cmsChatWidget?.suggestion3 || 'Хочу заказать демо',
  ].filter(Boolean);

  const handleSend = async (text = input) => {
    if (!text.trim() || isLoading) return;

    const userMsg = { role: 'user', text };

    // --- ДОБАВЛЕНО: Формируем историю для отправки на бэкенд ---
    const historyPayload = [...messages, userMsg]
      .slice(1) // Пропускаем начальное приветствие бота
      .map(m => ({
        role: m.role,
        text: m.text
      }));

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const endpoint = new URL(`${STRAPI_URL}/api/chat`, window.location.origin).toString();

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          chatInput: text,
          history: historyPayload, // --- ДОБАВЛЕНО: Теперь история улетает в Strapi ---
        })
      });

      if (!response.ok) {
        throw new Error(`Chat API error: ${response.status}`);
      }

      const data = await response.json();
      const answer = data?.reply || "Извините, сейчас я не могу ответить. Попробуйте позже.";

      setMessages(prev => [...prev, { role: 'model', text: answer }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', text: "Өкінішке қарай, қазіргі уақытта біздің AI-ассистент сізге кеңес бере алмайды. Кері байланыс формасындағы өтінімді толтырыңыз, мамандарымыз сізге жауап береді. \n К сожалению, сейчас наш AI-ассистент не может проконсультировать вас. Пожалуйста, заполните заявку в форме обратной связи, и наши специалисты ответят вам. \n Our AI assistant is currently unavailable. Please complete the request form, and our team will get back to you shortly. Thank you for your understanding." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const themeClasses = {
    bg: theme === 'dark' ? 'bg-[#192429]/95 border-white/10 text-white' : 'bg-white/95 border-gray-200 text-[#1e3040]',
    header: theme === 'dark' ? 'bg-gradient-to-r from-[#192429] to-[#324752]' : 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5]',
    userBubble: 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429]',
    botBubble: theme === 'dark' ? 'bg-[#324752]/50 text-gray-200' : 'bg-gray-100 text-[#1e3040]',
    input: theme === 'dark' ? 'bg-[#192429] text-white border-white/10' : 'bg-white text-[#1e3040] border-gray-300',
    chip: theme === 'dark' ? 'bg-[#324752]/50 hover:bg-[#00EAEA]/20 text-[#00EAEA] border-[#00EAEA]/20' : 'bg-[#00EAEA]/10 hover:bg-[#00EAEA]/20 text-[#007a7a] border-[#00EAEA]/30',
  };

  const ChatMarkdown = ({ text }) => (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkBreaks]}
      components={{
        p: ({ children }) => <p className="mb-2 last:mb-0 whitespace-pre-wrap">{children}</p>,
        ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-1">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-1">{children}</ol>,
        li: ({ children }) => <li>{children}</li>,
        a: ({ href, children }) => (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 text-[#00A8B5] hover:text-[#00EAEA]"
          >
            {children}
          </a>
        ),
        code: ({ inline, className, children, ...props }) => {
          if (inline) {
            return (
              <code
                className={`px-1 py-0.5 rounded text-[12px] ${theme === 'dark' ? 'bg-black/30 text-[#9ce8ff]' : 'bg-white/60 text-[#24414d]'}`}
                {...props}
              >
                {children}
              </code>
            );
          }

          return (
            <pre className={`mb-2 p-2 rounded-lg overflow-x-auto ${theme === 'dark' ? 'bg-black/35' : 'bg-white/70'}`}>
              <code className={className} {...props}>
                {children}
              </code>
            </pre>
          );
        },
      }}
    >
      {text || ''}
    </ReactMarkdown>
  );

  return (
    <div className={`fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3 sm:gap-4 font-sans ${isOpen ? '' : 'pointer-events-none'}`}>
      {/* CHAT WINDOW */}
      <div
        className={`
          transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] origin-bottom-right
          ${isOpen ? 'scale-100 opacity-100 translate-y-0 pointer-events-auto' : 'scale-90 opacity-0 translate-y-10 pointer-events-none'}
          w-[min(380px,calc(100vw-1.5rem))] sm:w-[380px] max-w-[380px] h-[min(68svh,500px)] sm:h-[550px] max-h-[80svh] rounded-3xl shadow-2xl overflow-hidden border backdrop-blur-xl flex flex-col
          ${themeClasses.bg}
        `}
      >
        {/* Header */}
        <div className={`${themeClasses.header} p-3 sm:p-4 flex justify-between items-center text-white shadow-md z-10 relative overflow-hidden`}>
          <div className="absolute inset-0 bg-white/5 opacity-50 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
          <div className="flex items-center gap-3 relative z-10">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm border border-white/20 shadow-inner">
                <Sparkles size={20} className="text-yellow-300" />
              </div>
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-[#00EAEA] rounded-full animate-pulse"></div>
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">{cmsChatWidget?.agentName || 'Company AI Assistant'}</h3>
              <p className="text-[10px] opacity-80 uppercase tracking-wider font-semibold">
                {cmsChatWidget?.agentStatus || 'Online Support'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-white/10 rounded-full transition-colors relative z-10"
          >
            <X size={20} />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
              <div className={`
                max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm relative
                ${msg.role === 'user'
                  ? `${themeClasses.userBubble} rounded-br-sm`
                  : `${themeClasses.botBubble} rounded-bl-sm`}
              `}>
                {msg.role === 'model'
                  ? <ChatMarkdown text={msg.text} />
                  : <span className="whitespace-pre-wrap">{msg.text}</span>}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start animate-in fade-in duration-300">
              <div className={`${themeClasses.botBubble} p-4 rounded-2xl rounded-bl-sm flex gap-1 items-center`}>
                <div className="w-1.5 h-1.5 bg-[#00EAEA] rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-[#00EAEA] rounded-full animate-bounce" style={{ animationDelay: '0.15s' }}></div>
                <div className="w-1.5 h-1.5 bg-[#00EAEA] rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions & Input */}
        <div className={`p-3 sm:p-4 pt-2 border-t backdrop-blur-sm ${theme === 'dark' ? 'border-white/5 bg-black/20' : 'border-gray-200 bg-white/50'}`}>
          {messages.length < 3 && !isLoading && (
            <div className="flex flex-col gap-2 mb-3">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(s)}
                  className={`w-full text-left text-xs px-3 py-1.5 rounded-full border transition-all hover:scale-105 active:scale-95 shadow-sm ${themeClasses.chip}`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="relative flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={cmsChatWidget?.inputPlaceholder || 'Спросите о решениях компании...'}
              className={`w-full p-3 pr-10 rounded-xl resize-none text-sm outline-none focus:ring-2 focus:ring-[#00EAEA]/50 transition-all shadow-inner border ${themeClasses.input}`}
              rows="1"
              style={{ minHeight: '44px', maxHeight: '100px' }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className="absolute right-2 bottom-2 p-1.5 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] text-[#192429] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg active:scale-95 transform"
            >
              {isLoading ? <span className="w-4 h-4 block rounded-full border-2 border-white/30 border-t-white animate-spin"></span> : <ArrowRight size={16} />}
            </button>
          </div>
          <div className="text-[10px] text-center mt-2 opacity-40 font-medium">
            Powered by AI
          </div>
        </div>
      </div>

      {/* TOGGLE BUTTON */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          pointer-events-auto group relative w-12 h-12 sm:w-16 sm:h-16 rounded-full shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-110 flex items-center justify-center
          ${isOpen ? 'bg-[#324752] rotate-90' : 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5]'}
        `}
      >
        <span className={`absolute inset-0 rounded-full bg-white opacity-20 group-hover:opacity-0 ${!isOpen && hasUnreadModelMessages ? 'animate-ping block' : 'hidden'}`}></span>
        {isOpen ? <X className="text-white" size={24} /> : <MessageSquare className="text-white fill-white" size={22} />}

        {/* Unread badge */}
        {!isOpen && hasUnreadModelMessages && (
          <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 border-2 border-white rounded-full flex items-center justify-center">
            <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
          </span>
        )}
      </button>
    </div>
  );
};

// --- MAIN COMPONENT ---

const MainPage = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [activeProductsSectionIndex, setActiveProductsSectionIndex] = useState(0);
  const [leadForm, setLeadForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    message: '',
    direction: '',
  });
  const [leadStatus, setLeadStatus] = useState({ loading: false, success: false, errorCode: null });

  // CMS data fetching
  const { locale } = useLocale();
  const { data: cmsHome, loading: homeLoading } = useStrapiData(() => getHomePage(locale), [locale]);

  // ─── Hero ────────────────────────────────────────────
  const hero = {
    badge: cmsHome?.hero?.badgeText || '',
    titlePrimary: cmsHome?.hero?.titlePrimary || '',
    titleAccent: cmsHome?.hero?.titleAccent || '',
    subtitle: cmsHome?.hero?.subtitle || '',
    ctaLabel: cmsHome?.hero?.primaryCta?.label || '',
    ctaUrl: cmsHome?.hero?.primaryCta?.url?.trim() || '',
    secondaryCtaLabel: cmsHome?.hero?.secondaryCta?.label || '',
    secondaryCtaUrl: cmsHome?.hero?.secondaryCta?.url?.trim() || '',
  };

  // ─── Client Logos ────────────────────────────────────
  const clientLogos = cmsHome?.client_logos;

  const logoItems = (clientLogos?.logos && clientLogos.logos.length > 0)
    ? clientLogos.logos.map(l => ({
      title: l.title || '',
      src: l.logo ? getStrapiMedia(l.logo) : null,
    }))
    : [];
  const logosHeading = clientLogos?.heading || '';

  // ─── Awards ──────────────────────────────────────────
  const awardsData = cmsHome?.awards;
  const awardsHeading = awardsData?.heading || '';
  const awardsDesc = awardsData?.description || '';
  const awardsList = (awardsData?.awards && awardsData.awards.length > 0)
    ? awardsData.awards.map(a => a.title || '').filter(Boolean)
    : [];

  // ─── Testimonials ────────────────────────────────────
  const testimonialsHeading = cmsHome?.testimonials?.heading || '';
  const testimonialsButtonText = cmsHome?.testimonials?.buttonText || '';

  // Use testimonials from home-page CMS relation (only selected ones, in order)
  const cmsHomeTestimonials = cmsHome?.testimonials?.testimonials;
  const testimonials = (cmsHomeTestimonials && cmsHomeTestimonials.length > 0)
    ? cmsHomeTestimonials.map(t => ({
      name: t.name || '',
      role: t.role || '',
      company: t.company || '',
      quote: t.quote || '',
      image: t.avatar ? getStrapiMedia(t.avatar) : null,
    }))
    : [];
  const testimonialsBatchSize = cmsHome?.testimonials?.initialItemsCount || 3;
  const testimonialsLoadMoreLabel = cmsHome?.testimonials?.loadMoreLabel || 'Показать ещё';
  const {
    visibleItems: visibleTestimonials,
    hasMore: hasMoreTestimonials,
    showMore: showMoreTestimonials,
  } = useIncrementalList(testimonials, testimonialsBatchSize, [locale]);

  // ─── About Preview ───────────────────────────────────
  const aboutData = cmsHome?.about_preview;
  const aboutBadge = aboutData?.badgeText || '';
  const aboutHeading = aboutData?.heading || '';
  const aboutKeyFacts = (aboutData?.keyFacts && aboutData.keyFacts.length > 0)
    ? aboutData.keyFacts.map(f => f.title || '').filter(Boolean)
    : [];
  const aboutKeyFactsHeading = aboutData?.keyFactsHeading || '';
  const aboutPartnersHeading = aboutData?.partnerBadgesHeading || '';
  const aboutPartnersDescription = aboutData?.partnerBadgesDescription || '';
  const aboutStats = (aboutData?.stats && aboutData.stats.length > 0)
    ? aboutData.stats.map(s => ({ value: s.value || '', label: s.label || '' })).filter((stat) => stat.value || stat.label)
    : [];
  const aboutPartners = (aboutData?.partnerBadges && aboutData.partnerBadges.length > 0)
    ? aboutData.partnerBadges.map(p => ({ title: p.title || '', icon: p.description || '' })).filter((partner) => partner.title || partner.icon)
    : [];

  // ─── News Preview ────────────────────────────────────
  const newsConfig = cmsHome?.news;
  const newsHeading = newsConfig?.heading || '';
  const newsSubheading = newsConfig?.subheading || '';
  const newsCardCtaLabel = newsConfig?.ctaButton?.label || '';
  const formatMediaDate = (manualDate) => {
    return formatLocalizedDate(manualDate, locale);
  };
  // Use news from home-page CMS relation (only selected ones, in order)
  const cmsHomeNews = cmsHome?.news?.media_posts;
  const newsList = (cmsHomeNews && cmsHomeNews.length > 0)
    ? cmsHomeNews.map(p => ({
      id: p.slug || p.id,
      title: p.title || '',
      excerpt: p.thesis || p.excerpt || p.description || '',
      category: p.category_media?.name || p.category || '',
      date: formatMediaDate(p.displayDate),
      image: p.coverImage ? getStrapiMedia(p.coverImage) : null,
      author: p.author || null,
    }))
    : [];
  const newsBatchSize = newsConfig?.initialItemsCount || 6;
  const newsLoadMoreLabel = newsConfig?.loadMoreLabel || 'Показать ещё';
  const {
    visibleItems: visibleNewsList,
    hasMore: hasMoreNews,
    showMore: showMoreNews,
  } = useIncrementalList(newsList, newsBatchSize, [locale]);

  // ─── Solutions ───────────────────────────────────────
  const normalizeRelation = (entry) => entry?.data || entry || null;
  const normalizeProduct = (entry) => {
    const product = normalizeRelation(entry);
    if (!product) return null;

    const category = normalizeRelation(product.category_product);

    return {
      id: product.documentId || product.id,
      slug: product.slug || product.documentId || product.id,
      title: product.title || '',
      description: product.description || '',
      category: category?.name || '',
      banner: product.banner ? getStrapiMedia(product.banner) : '',
      tags: Array.isArray(product.tags)
        ? product.tags
          .map((tag) => (typeof tag === 'string' ? tag : tag?.label))
          .filter(Boolean)
        : [],
    };
  };

  const solutionsSections = (cmsHome?.productsSections || [])
    .map((section, idx) => {
      const listedProducts = (section?.products || []).map(normalizeProduct).filter(Boolean);
      const featuredProduct = normalizeProduct(section?.featuredProduct) || listedProducts[0] || null;

      if (!featuredProduct && listedProducts.length === 0) return null;

      const featuredKey = featuredProduct?.id || featuredProduct?.slug;
      const secondaryProducts = listedProducts.filter((product) => {
        const currentKey = product?.id || product?.slug;
        return currentKey !== featuredKey;
      });

      return {
        id: section?.id || idx,
        title: section?.title || `Раздел ${idx + 1}`,
        detailsButtonLabel: section?.detailsButtonLabel || 'Подробнее',
        featuredProduct,
        secondaryProducts,
      };
    })
    .filter(Boolean);

  useEffect(() => {
    if (activeProductsSectionIndex < solutionsSections.length) return;
    setActiveProductsSectionIndex(0);
  }, [activeProductsSectionIndex, solutionsSections.length]);

  const activeSolutionsSection = solutionsSections[activeProductsSectionIndex] || null;
  const leadDirectionOptions = getLeadDirectionOptions(cmsHome);
  const isSecondarySolutionsPalette = activeProductsSectionIndex > 0;
  const solutionsAccentGradient = isSecondarySolutionsPalette
    ? 'from-[#6202EE] to-[#3B0664]'
    : 'from-[#00EAEA] to-[#00A8B5]';
  const solutionsAccentText = isSecondarySolutionsPalette ? 'text-[#A970FF]' : 'text-[#00EAEA]';
  const solutionsAccentDotBorder = isSecondarySolutionsPalette ? 'border-[#A970FF]' : 'border-[#00EAEA]';
  const solutionsAccentDotBg = isSecondarySolutionsPalette ? 'bg-[#A970FF]' : 'bg-[#00EAEA]';
  const solutionsCtaTextClass = isSecondarySolutionsPalette ? 'text-white' : 'text-[#192429]';

  const solutionsCtaLabel = cmsHome?.solutionsButton?.label || 'View all';
  const solutionsCtaUrl = cmsHome?.solutionsButton?.url || '/products';

  // ─── Contact Form ────────────────────────────────────
  const contactData = cmsHome?.contact_form;
  const contactHeading = contactData?.heading || '';
  const contactPhone = contactData?.phone || '';
  const contactEmail = contactData?.email || '';
  const contactSubmitLabel = contactData?.submitButtonLabel || '';
  const contactPrivacy = contactData?.privacyText || '';
  const contactPhoneLabel = contactData?.phoneLabel || '';
  const contactEmailLabel = contactData?.emailLabel || '';
  const contactNameLabel = contactData?.nameLabel || '';
  const contactNamePlaceholder = contactData?.namePlaceholder || '';
  const contactPhonePlaceholder = contactData?.phonePlaceholder || '';
  const contactEmailPlaceholder = contactData?.emailPlaceholder || '';
  const contactMessageLabel = contactData?.messageLabel || '';
  const contactMessagePlaceholder = contactData?.messagePlaceholder || '';
  const contactDirectionLabel = contactData?.directionLabel || 'Направление';
  const contactDirectionPlaceholder = contactData?.directionPlaceholder || 'Выберите направление';

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleHeroCtaClick = (url, fallbackSectionId) => {
    if (!url) {
      scrollToSection(fallbackSectionId);
      return;
    }

    if (/^(https?:|mailto:|tel:)/i.test(url)) {
      window.location.assign(url);
      return;
    }

    if (url.startsWith('#')) {
      scrollToSection(url.slice(1));
      return;
    }

    navigate(url);
  };

  const handleLeadFieldChange = (field) => (event) => {
    const value = event.target.value;
    setLeadForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLeadSubmit = async (event) => {
    event.preventDefault();

    setLeadStatus({ loading: true, success: false, errorCode: null });

    try {
      await submitLeadForm({
        fullName: leadForm.fullName,
        phone: leadForm.phone,
        email: leadForm.email,
        message: leadForm.message,
        direction: leadForm.direction,
        source: 'main-page',
        locale,
      });

      setLeadStatus({ loading: false, success: true, errorCode: null });
      setLeadForm({
        fullName: '',
        phone: '',
        email: '',
        message: '',
        direction: '',
      });
    } catch (error) {
      setLeadStatus({
        loading: false,
        success: false,
        errorCode: getErrorCode(error),
      });
    }
  };

  // ─── Geography ───────────────────────────────────────
  const geoData = cmsHome?.geography;
  const geoHeading = geoData?.heading || '';
  const geoSubheading = geoData?.subheading || '';

  if (homeLoading) {
    return <LoadingSpinner />;
  }

  // Theme styles configuration
  const themeStyles = {
    bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    text: theme === 'dark' ? 'text-white' : 'text-[#1e3040]',
    textMuted: theme === 'dark' ? 'text-[#EFF0F1]/70' : 'text-[#5a7080]',
    navBg: theme === 'dark' ? 'bg-[#192429]/90 border-white/5' : 'bg-[#EFF0F1]/90 border-gray-200',
    cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
    cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
    sectionBg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    inputBg: theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-white border-gray-300 text-[#1e3040]',
    blobColor: theme === 'dark' ? 'bg-[#00EAEA]/10' : 'bg-[#00EAEA]/5',
  };

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 selection:text-[#192429] transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>

      {/* --- NAVIGATION --- */}
      <Navigation theme={theme} />

      {/* --- HERO SECTION --- */}
      <header className="relative overflow-hidden pt-28 pb-14 sm:pt-32 sm:pb-16 lg:pt-36 lg:pb-20 xl:min-h-screen xl:flex xl:flex-col xl:justify-center xl:pt-40 xl:pb-32">
        {/* Text Container aligned with the rest of the site */}
        <div className="container mx-auto px-6 relative z-10">
          <div className="grid items-end gap-10">
            <div className="w-full max-w-4xl">
            <div className={`inline-flex max-w-full items-start gap-2 rounded-2xl border px-3 py-1.5 text-left text-[9px] font-bold uppercase leading-[1.2] tracking-[0.12em] text-[#00EAEA] sm:items-center sm:rounded-full sm:px-3 sm:py-1 sm:text-xs sm:tracking-[0.18em] md:max-w-none md:whitespace-nowrap mb-5 sm:mb-6 ${theme === 'dark' ? 'border-slate-700 bg-slate-800/50' : 'border-[#00A8B5]/30 bg-[#00EAEA]/8'}`}>
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#00EAEA] animate-pulse sm:mt-0"></span>
              {hero.badge}
            </div>
            <h1 className={`text-4xl leading-[0.95] sm:text-5xl lg:text-6xl xl:text-7xl font-bold mb-6 sm:mb-8 max-w-[11ch] ${theme === 'dark' ? 'text-white' : 'text-[#1e3040]'}`}>
              <span className="block">{hero.titlePrimary}</span>
              {hero.titleAccent && <span className="block text-[#00EAEA]">{hero.titleAccent}</span>}
            </h1>
            <p className={`text-base sm:text-lg lg:text-xl mb-8 sm:mb-10 max-w-xl lg:max-w-2xl leading-relaxed ${theme === 'dark' ? 'text-slate-300' : 'text-[#5a7080]'}`}>
              {hero.subtitle}
            </p>
            {(hero.ctaLabel || hero.secondaryCtaLabel) && (
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 max-w-xl">
                {hero.ctaLabel && (
                  <button
                    onClick={() => handleHeroCtaClick(hero.ctaUrl, 'contact-form')}
                    className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] rounded-lg text-[#192429] font-bold text-base sm:text-lg hover:shadow-[0_0_20px_rgba(0,234,234,0.3)] transition-all flex items-center justify-center gap-2 group"
                  >
                    {hero.ctaLabel}
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
                {hero.secondaryCtaLabel && (
                  <button
                    onClick={() => handleHeroCtaClick(hero.secondaryCtaUrl, 'solutions')}
                    className={`w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-lg font-bold text-base sm:text-lg transition-all ${theme === 'dark' ? 'bg-slate-800/50 border border-slate-700 text-white hover:bg-slate-800 backdrop-blur-sm' : 'bg-white border border-gray-300 text-[#1e3040] hover:bg-gray-50 shadow-sm'}`}
                  >
                    {hero.secondaryCtaLabel}
                  </button>
                )}
              </div>
            )}
            </div>
          </div>
        </div>
      </header>


      {/* --- CLIENTS TICKER --- */}
      <div className={`w-full border-y py-10 overflow-hidden ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-gray-200'}`}>
        <div className="container mx-auto px-4 sm:px-6 mb-6">
          <p className="text-xs text-center text-gray-500 uppercase tracking-widest font-bold">{logosHeading}</p>
        </div>
        <div className="relative flex overflow-x-hidden group">
          <div className="animate-marquee whitespace-nowrap flex items-center gap-16 px-4">
            {[...logoItems, ...logoItems, ...logoItems].map((logo, i) => (
              <div key={i} className="flex h-20 w-44 flex-none items-center justify-center px-4 py-3 opacity-70 transition-opacity duration-300 hover:opacity-100 sm:h-24 sm:w-52 sm:px-5">
                <div className="flex h-full w-full items-center justify-center">
                  <img src={logo.src} alt={logo.title} className="h-full w-full object-contain" onError={(e) => e.target.style.display = 'none'} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <SectionDivider theme={theme} />

      {/* --- TECH SOLUTIONS --- */}
      <section className="py-24 relative overflow-hidden" id="solutions">
        <div className={`absolute inset-0 -z-20 ${isSecondarySolutionsPalette ? 'bg-[#6202EE]/8' : 'bg-[#00EAEA]/5'}`}></div>
        <div className="container mx-auto px-4 sm:px-6">
          {solutionsSections.length > 0 && activeSolutionsSection && (
            <div className="relative z-20 mb-14">
              <div className="mb-8 overflow-x-auto no-scrollbar">
                <div className="flex min-w-max justify-start sm:justify-center gap-3 px-1">
                {solutionsSections.map((section, idx) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveProductsSectionIndex(idx)}
                    className={`px-6 py-3 rounded-full text-sm font-bold transition-all border ${activeProductsSectionIndex === idx
                        ? `bg-gradient-to-r ${isSecondarySolutionsPalette ? 'from-[#6202EE] to-[#3B0664] text-white' : 'from-[#00EAEA] to-[#00A8B5] text-[#192429]'} border-transparent`
                        : theme === 'dark' ? 'bg-black/30 text-gray-300 border-white/10 hover:text-[#00EAEA] hover:bg-white/5' : 'bg-white text-[#5a7080] border-gray-300 hover:text-[#00A8B5] hover:border-[#00A8B5]/40 hover:bg-gray-50'
                      }`}
                  >
                    {section.title}
                  </button>
                ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {activeSolutionsSection.featuredProduct && (
                  <Link
                    to={`/products/${activeSolutionsSection.featuredProduct.slug}`}
                    className={`group lg:col-span-2 rounded-3xl border p-6 sm:p-8 lg:p-10 flex flex-col min-h-[420px] sm:min-h-[560px] ${themeStyles.cardBorder} ${themeStyles.cardBg}`}
                  >
                    {activeSolutionsSection.featuredProduct.banner && (
                      <img
                        src={activeSolutionsSection.featuredProduct.banner}
                        alt={activeSolutionsSection.featuredProduct.title}
                        className="h-12 w-auto object-contain object-left mb-8"
                      />
                    )}
                    <h3 className={`text-3xl sm:text-4xl font-bold mb-5 sm:mb-6 leading-tight ${themeStyles.text}`}>
                      {activeSolutionsSection.featuredProduct.title}
                    </h3>
                    <p className={`text-base sm:text-xl leading-relaxed mb-8 sm:mb-10 ${themeStyles.textMuted}`}>
                      {activeSolutionsSection.featuredProduct.description}
                    </p>
                    {activeSolutionsSection.featuredProduct.tags.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 sm:gap-x-10 gap-y-3 sm:gap-y-4 mb-8 sm:mb-10">
                        {activeSolutionsSection.featuredProduct.tags.map((tag, idx) => (
                          <span key={`${tag}-${idx}`} className={`inline-flex items-center text-base sm:text-lg font-semibold ${themeStyles.textMuted}`}>
                            <span className={`w-3 h-3 rounded-full mr-3 relative border ${solutionsAccentDotBorder}`}>
                              <span className={`absolute inset-[3px] rounded-full ${solutionsAccentDotBg}`}></span>
                            </span>
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className={`mt-auto pt-8 border-t ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                      <span className={`inline-flex items-center font-bold text-lg sm:text-xl ${solutionsAccentText}`}>
                        {activeSolutionsSection.detailsButtonLabel} <ArrowRight size={18} className="ml-2 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </Link>
                )}

                <div className="space-y-6">
                  {activeSolutionsSection.secondaryProducts.map((product) => (
                    <Link
                      key={product.id || product.slug}
                      to={`/products/${product.slug}`}
                      className={`group rounded-3xl border p-6 sm:p-8 flex flex-col min-h-[240px] sm:min-h-[280px] ${themeStyles.cardBorder} ${themeStyles.cardBg}`}
                    >
                      <h4 className={`text-2xl sm:text-3xl font-bold mb-4 leading-tight ${themeStyles.text}`}>{product.title}</h4>
                      <p className={`text-base sm:text-lg leading-relaxed mb-8 ${themeStyles.textMuted}`}>{product.description}</p>
                      <div className={`mt-auto pt-5 border-t ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                        <span className={`inline-flex items-center font-bold text-lg ${solutionsAccentText}`}>
                          {activeSolutionsSection.detailsButtonLabel} <ArrowRight size={18} className="ml-2 group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="text-center relative z-20 py-10">
            <Link to={solutionsCtaUrl} className={`inline-flex items-center px-8 py-4 rounded-xl font-bold transition-all hover:-translate-y-1 bg-gradient-to-r ${solutionsAccentGradient} ${solutionsCtaTextClass}`}>
              {solutionsCtaLabel}
              <ArrowRight size={20} className="ml-2" />
            </Link>
          </div>
        </div>
      </section>

      {/* --- GARTNER AWARDS SECTION --- */}
      <section className={`py-16 border-y ${theme === 'dark' ? 'bg-[#192429]/50 border-white/5' : 'bg-white border-gray-200'}`}>
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="lg:w-1/3">
              <h2 className={`text-3xl font-bold mb-4 ${themeStyles.text}`}>{awardsHeading}</h2>
              <p className={`text-lg ${themeStyles.textMuted}`}>{awardsDesc}</p>
            </div>
            <div className="lg:w-2/3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {awardsList.map((award, i) => (
                <div key={i} className={`relative flex items-center gap-3 p-4 pt-6 rounded-xl border overflow-hidden ${theme === 'dark' ? 'bg-black/20 border-white/5' : 'bg-white border-gray-100'} shadow-sm animate-float`} style={{ animationDelay: `${i * 0.5}s` }}>
                  {/* Ribbon / Tab */}
                  <Ribbon />

                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#002856] font-serif font-black text-xl flex-shrink-0 shadow-sm border border-gray-100">
                    G
                  </div>
                  <span className={`text-sm font-bold ${themeStyles.text}`}>{award}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <SectionDivider theme={theme} />

      {/* --- TESTIMONIALS (ONLY QUOTES) --- */}
      <section className={`py-24 relative ${themeStyles.cardBg}`}>
        <div className="container mx-auto px-4 sm:px-6">
          <h2 className={`text-3xl font-bold mb-12 text-center ${themeStyles.text}`}>{testimonialsHeading}</h2>
          <div className="grid md:grid-cols-3 gap-8 mb-12">
            {visibleTestimonials.map((t, i) => (
              <div key={i} className={`p-8 rounded-2xl border flex flex-col h-full ${theme === 'dark' ? 'border-white/10 bg-[#192429]' : 'border-gray-200 bg-white'}`}>
                <div className="mb-6 text-[#00EAEA]"><Quote size={32} /></div>
                <p className={`text-lg font-medium italic mb-8 flex-grow ${themeStyles.text}`}>{t.quote}</p>
                <div className={`flex items-center gap-4 mt-auto pt-6 border-t ${theme === 'dark' ? 'border-gray-200/20' : 'border-gray-200'}`}>
                  {t.image && <img src={t.image} alt={t.name} className="w-12 h-12 rounded-full object-cover" />}
                  {!t.image && <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00EAEA] to-[#00A8B5] flex items-center justify-center text-[#192429] font-bold text-lg">{t.name?.charAt(0)}</div>}
                  <div>
                    <div className={`font-bold ${themeStyles.text}`}>{t.name}</div>
                    <div className={`text-xs ${themeStyles.textMuted}`}>{t.role}</div>
                    {t.company && <div className={`text-xs ${themeStyles.textMuted}`}>{t.company}</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {hasMoreTestimonials && (
              <button
                type="button"
                onClick={showMoreTestimonials}
                className={`inline-flex items-center px-8 py-3 rounded-lg font-bold border transition-colors ${theme === 'dark' ? 'border-white/10 text-white hover:bg-white/5' : 'border-gray-300 text-[#1e3040] hover:bg-gray-100'}`}
              >
                {testimonialsLoadMoreLabel}
              </button>
            )}
            <Link to="/cases" className="inline-flex items-center px-8 py-3 rounded-lg font-bold text-[#192429] bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] transition-colors">
              {testimonialsButtonText} <ArrowRight size={18} className="ml-2" />
            </Link>
          </div>
        </div>
      </section>

      <SectionDivider theme={theme} />

      {/* --- GEOGRAPHY MAP (SCROLL-LOCK) --- */}
      <MapSection theme={theme} themeStyles={themeStyles} geoHeading={geoHeading} geoSubheading={geoSubheading} />

      <SectionDivider theme={theme} />

      {/* --- ABOUT --- */}
      <section className={`py-24 relative overflow-hidden ${theme === 'dark' ? 'bg-[#192429]' : 'bg-white'}`}>
        <div className="container mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className={`inline-block px-3 py-1 mb-6 rounded-full border text-xs font-bold ${theme === 'dark' ? 'bg-white/5 border-white/10 text-[#EFF0F1]' : 'bg-[#00EAEA]/8 border-[#00A8B5]/25 text-[#007a7a]'}`}>{aboutBadge}</div>
              <h2 className={`text-3xl sm:text-4xl md:text-5xl font-bold mb-8 leading-tight ${themeStyles.text}`} dangerouslySetInnerHTML={{ __html: aboutHeading.replace(/\n/g, '<br />') }} />
              <div className="space-y-8">
                <div>
                  {aboutKeyFactsHeading && <h3 className={`text-xl font-semibold mb-2 ${themeStyles.text}`}>{aboutKeyFactsHeading}</h3>}
                  {aboutKeyFacts.length > 0 && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      {aboutKeyFacts.map((item, i) => (
                        <li key={i} className={`flex items-center gap-3 font-medium ${themeStyles.textMuted}`}><div className="w-2 h-2 bg-[#00EAEA] rounded-full"></div>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className={`mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t pt-8 ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                {aboutStats.map((stat, i) => (
                  <div key={i}>
                    <div className={`text-4xl font-extrabold ${themeStyles.text}`}>{stat.value}</div>
                    <div className={`text-sm font-medium leading-tight mt-2 ${themeStyles.textMuted}`}>{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className={`aspect-square rounded-2xl border p-8 flex flex-col justify-between overflow-hidden relative shadow-2xl ${themeStyles.cardBg} ${themeStyles.cardBorder} shadow-[#324752]/10`}>
                <div className="absolute inset-0 bg-cover bg-center opacity-10 grayscale" style={aboutData?.backgroundImage ? { backgroundImage: `url(${getStrapiMedia(aboutData.backgroundImage)})` } : {}}></div>
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-[#00EAEA]/30"><Award size={32} className="text-[#192429]" /></div>
                  <h3 className={`text-2xl sm:text-3xl font-bold mb-3 leading-tight ${themeStyles.text}`}>{aboutPartnersHeading}</h3>
                  <p className={`text-base sm:text-lg ${themeStyles.textMuted}`}>{aboutPartnersDescription}</p>
                </div>
                <div className="relative z-10 space-y-3 mt-8">
                  {aboutPartners.map((p, i) => (
                    <div key={i} className={`flex items-center gap-3 p-3 rounded-lg backdrop-blur-md border shadow-sm ${theme === 'dark' ? 'bg-black/40 border-white/10' : 'bg-white/90 border-gray-200'}`}>
                      <Award size={20} className="text-[#00EAEA]" />
                      <span className={`text-sm font-bold ${theme === 'dark' ? 'text-[#EFF0F1]' : 'text-[#324752]'}`}>{p.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SectionDivider theme={theme} />

      {/* --- NEWS & INSIGHTS --- */}
      <section className={`py-24 ${theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]'}`}>
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12">
            <div>
              <h2 className={`text-3xl font-bold mb-2 ${themeStyles.text}`}>{newsHeading}</h2>
              <p className={themeStyles.textMuted}>{newsSubheading}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
            {visibleNewsList.map((article, idx) => (
              <article key={article.id || idx} className="group cursor-pointer flex flex-col h-full">
                <Link to={`/media/${article.id}`} className="flex flex-col h-full">
                  <div className={`aspect-[16/10] rounded-2xl overflow-hidden relative mb-6 border ${theme === 'dark' ? 'bg-[#324752] border-white/5' : 'bg-gray-200 border-gray-200'}`}>
                    {article.image && <img src={article.image} alt={article.title} className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105 opacity-80 group-hover:opacity-100" />}
                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg text-xs font-bold text-[#00A8B5] uppercase tracking-wide shadow-sm">{article.category}</div>
                  </div>
                  <div className={`flex items-center gap-3 text-sm mb-3 ${themeStyles.textMuted}`}>
                    {article.date && <div className="flex items-center gap-1"><Calendar size={14} /> {article.date}</div>}
                    {article.date && article.author && <div className="w-1 h-1 bg-gray-500 rounded-full"></div>}
                    {article.author && <div className="flex items-center gap-1"><User size={14} /> {article.author}</div>}
                  </div>
                  <h3 className={`text-xl font-bold mb-3 group-hover:text-[#00EAEA] transition-colors leading-tight ${themeStyles.text}`}>
                    {article.title}
                  </h3>
                  <div className={`mb-4 flex-grow overflow-hidden ${themeStyles.textMuted}`}>
                    <RichTextContent
                      className={`prose prose-sm max-w-none prose-p:my-0 prose-p:font-normal prose-headings:my-0 prose-strong:font-extrabold prose-p:text-inherit [&_ul]:my-1 [&_ol]:my-1 max-h-[4.5rem] ${theme === 'dark' ? 'prose-invert prose-headings:text-white prose-strong:text-white' : 'prose-headings:text-[#1e3040] prose-strong:text-[#1e3040]'}`}
                      content={article.excerpt}
                    />
                  </div>
                </Link>
                {newsCardCtaLabel && (
                  <div className="flex items-center text-[#00EAEA] font-bold text-sm mt-auto">
                    <Link to={`/media/${article.id}`} className="flex items-center hover:text-[#00A8B5] transition-colors">{newsCardCtaLabel} <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" /></Link>
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            {hasMoreNews && (
              <button
                type="button"
                onClick={showMoreNews}
                className={`inline-flex items-center px-8 py-3 rounded-lg font-bold border transition-colors ${theme === 'dark' ? 'border-white/10 text-white hover:bg-white/5' : 'border-gray-300 text-[#1e3040] hover:bg-gray-100'}`}
              >
                {newsLoadMoreLabel}
              </button>
            )}
            <Link
              to={cmsHome?.news?.ctaButton?.url || '/media'}
              className="inline-flex items-center px-8 py-3 rounded-lg font-bold text-[#192429] bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] transition-colors"
            >
              {cmsHome?.news?.ctaButton?.label || 'Перейти в раздел Медиа'} <ArrowRight size={18} className="ml-2" />
            </Link>
          </div>
        </div>
      </section>

      <SectionDivider theme={theme} />

      {/* --- CONTACT FORM --- */}
      <section id="contact-form" className="py-24 relative">
        <div className={`absolute inset-0 -z-10 ${theme === 'dark' ? 'bg-[#00EAEA]/5' : 'bg-[#00EAEA]/5'}`}></div>
        <div className="container mx-auto px-4 sm:px-6">
          <div className={`rounded-3xl p-4 sm:p-8 md:p-16 border shadow-2xl relative overflow-hidden ${theme === 'dark' ? 'bg-[#192429] border-white/10 shadow-black/50' : 'bg-white border-gray-200 shadow-[#324752]/10'}`}>
            <div className="grid lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16 relative z-10">
              <div>
                <h2 className={`text-3xl md:text-4xl font-bold mb-6 ${themeStyles.text}`}>{contactHeading}</h2>
                <div className="space-y-6">
                  <div className={`flex items-center gap-4 ${themeStyles.textMuted}`}>
                    <div className="w-10 h-10 rounded-full bg-[#00EAEA]/10 flex items-center justify-center text-[#00EAEA]">
                      <Phone size={20} />
                    </div>
                    <div>
                      <div className="text-sm font-medium opacity-70">{contactPhoneLabel}</div>
                      <div className={`font-bold ${themeStyles.text}`}>{contactPhone}</div>
                    </div>
                  </div>

                  <div className={`flex items-center gap-4 ${themeStyles.textMuted}`}>
                    <div className="w-10 h-10 rounded-full bg-[#00EAEA]/10 flex items-center justify-center text-[#00EAEA]">
                      <Mail size={20} />
                    </div>
                    <div>
                      <div className="text-sm font-medium opacity-70">{contactEmailLabel}</div>
                      <div className={`font-bold ${themeStyles.text}`}>{contactEmail}</div>
                    </div>
                  </div>
                </div>
              </div>

              <form onSubmit={handleLeadSubmit} className={`space-y-4 p-5 sm:p-8 rounded-2xl border ${theme === 'dark' ? 'bg-black/20 border-white/5' : 'bg-gray-50 border-gray-200'}`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>{contactNameLabel}</label>
                    <input value={leadForm.fullName} onChange={handleLeadFieldChange('fullName')} required type="text" placeholder={contactNamePlaceholder} className={`rounded-lg px-4 py-3 w-full shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`} />
                  </div>
                  <div>
                    <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>{contactPhoneLabel}</label>
                    <input value={leadForm.phone} onChange={handleLeadFieldChange('phone')} type="tel" placeholder={contactPhonePlaceholder} className={`rounded-lg px-4 py-3 w-full shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`} />
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>{contactEmailLabel}</label>
                  <input value={leadForm.email} onChange={handleLeadFieldChange('email')} type="email" placeholder={contactEmailPlaceholder} className={`rounded-lg px-4 py-3 w-full shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`} />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>{contactDirectionLabel}</label>
                  <select value={leadForm.direction} onChange={handleLeadFieldChange('direction')} required className={`rounded-lg px-4 py-3 w-full shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`}>
                    <option value="">{contactDirectionPlaceholder}</option>
                    {leadDirectionOptions.map((option) => (
                      <option key={option.value} value={option.label}>{option.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>{contactMessageLabel}</label>
                  <textarea value={leadForm.message} onChange={handleLeadFieldChange('message')} rows="3" placeholder={contactMessagePlaceholder} className={`rounded-lg px-4 py-3 w-full shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`}></textarea>
                </div>
                <button disabled={leadStatus.loading} type="submit" className="w-full bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] disabled:opacity-60 disabled:cursor-not-allowed text-[#192429] font-bold py-4 rounded-lg shadow-lg">
                  {leadStatus.loading ? 'Отправка...' : contactSubmitLabel}
                </button>
                {(leadStatus.success || leadStatus.errorCode !== null) && (
                  <div className="flex items-center justify-center min-h-5" aria-live="polite">
                    {leadStatus.success ? (
                      <CheckCircle2 size={18} className="text-emerald-400" />
                    ) : (
                      <div className="flex items-center gap-2 text-red-300">
                        <X size={18} />
                        <span className="text-xs font-semibold tracking-[0.2em]">{leadStatus.errorCode}</span>
                      </div>
                    )}
                  </div>
                )}
                <p className={`text-xs text-center ${themeStyles.textMuted}`}>{contactPrivacy}</p>
              </form>
            </div>
          </div>
        </div>
      </section>

      <SectionDivider theme={theme} />

      {/* --- FOOTER COMPONENT --- */}
      <Footer theme={theme} />

      <style>{`
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .animate-marquee { animation: marquee 30s linear infinite; }
        @keyframes blob { 0% { transform: translate(0px, 0px) scale(1); } 33% { transform: translate(30px, -50px) scale(1.1); } 66% { transform: translate(-20px, 20px) scale(0.9); } 100% { transform: translate(0px, 0px) scale(1); } }
        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }
        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-10px); } 100% { transform: translateY(0px); } }
        .animate-float { animation: float 6s ease-in-out infinite; }
        .animate-gradient-x { background-size: 200% 200%; animation: gradientX 4s ease infinite; }
        @keyframes gradientX { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
      `}</style>
    </div>
  );
};

export default MainPage;