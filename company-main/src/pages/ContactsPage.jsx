import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import { PageHero } from '../components/ParticleBackground';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useStrapiData } from '../hooks/useStrapiData';
import { useLocale } from '../hooks/useLocale';
import { getHomePage, getOffices, getContactsPage, submitLeadForm } from '../lib/api';
import { getLeadDirectionOptions } from '../lib/leadDirections';
import { 
  Menu, X, ArrowRight, ChevronRight, Globe, ChevronLeft,
  MessageSquare, Shield, Database, Cloud, 
  Zap, Award, CheckCircle2, Download, FileText, 
  Sun, Moon, MapPin, Phone, Mail, PlayCircle, Layers, Server,
  Lock, BarChart3, Search, Clock, Printer, FileSpreadsheet, Send
} from 'lucide-react';

// Fix leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// --- SHARED COMPONENTS ---
const CompanyMark = ({ className = "h-10 w-auto", theme }) => (
  <span
    className={[className, "inline-flex items-center whitespace-nowrap font-black uppercase tracking-[0.26em]", theme === "dark" ? "text-white" : "text-[#324752]"].join(" ")}
    aria-label="Company"
  >
    Company
  </span>
);

const ICON_MAP = {
  MessageSquare: MessageSquare,
  Shield: Shield,
  Database: Database,
  Cloud: Cloud,
  Zap: Zap,
  Award: Award,
  Mail: Mail,
  Phone: Phone,
  Server: Server,
  Lock: Lock,
};

const toCoordinate = (value) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().replace(',', '.');
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const getErrorCode = (error) => {
  if (!(error instanceof Error)) return 500;
  const match = error.message.match(/\b(\d{3})\b/);
  return match ? Number(match[1]) : 500;
};

const ContactsPage = () => {
  const { theme } = useTheme();
  const [activeOffice, setActiveTab] = useState(null);
  const [leadForm, setLeadForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    message: '',
    direction: '',
  });
  const [leadStatus, setLeadStatus] = useState({ loading: false, success: false, errorCode: null });
  const formRef = useRef(null);
  const hasUserSelectedOfficeRef = useRef(false);

  // CMS data
  const { locale } = useLocale();
  const { data: cmsOffices, loading: officesLoading } = useStrapiData(() => getOffices(locale), [locale]);
  const { data: cmsPage, loading: pageLoading } = useStrapiData(() => getContactsPage(locale), [locale]);
  const { data: cmsHome, loading: homeLoading } = useStrapiData(() => getHomePage(locale), [locale]);

  const selectedOffices = Array.isArray(cmsPage?.offices?.offices) ? cmsPage.offices.offices : [];
  const sourceOffices = selectedOffices.length > 0 ? selectedOffices : (Array.isArray(cmsOffices) ? cmsOffices : []);

  const officeEntries = sourceOffices.map((office, index) => {
    const normalizedCityKey = (office.city || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const key = normalizedCityKey || office.slug || office.documentId || office.id || `office-${index}`;

    return [
      key,
      {
        city: office.city || '',
        address: office.address || '',
        addressDetails: office.addressDetails || '',
        phone: office.phone || '',
        email: office.email || '',
        mapCoords: `${office.lat ?? office.latitude ?? 0},${office.lng ?? office.longitude ?? 0}`,
        workHours: office.workHours || '',
        lat: toCoordinate(office.lat ?? office.latitude),
        lng: toCoordinate(office.lng ?? office.longitude),
      },
    ];
  });

  const officesMap = Object.fromEntries(officeEntries);
  const officeKeys = officeEntries.map(([key]) => key);

  useEffect(() => {
    if (officeKeys.length === 0) {
      if (!hasUserSelectedOfficeRef.current) {
        setActiveTab(null);
      }
      return;
    }

    if (!hasUserSelectedOfficeRef.current) {
      setActiveTab(officeKeys[0]);
      return;
    }

    if (!officeKeys.includes(activeOffice)) {
      setActiveTab(officeKeys[0]);
    }
  }, [officeKeys, activeOffice]);

  const themeStyles = {
    bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    text: theme === 'dark' ? 'text-white' : 'text-[#1e3040]',
    textMuted: theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]',
    navBg: theme === 'dark' ? 'bg-[#192429]/90 border-white/5' : 'bg-[#EFF0F1]/90 border-gray-200',
    cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
    cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
    footerBg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#324752]',
    footerText: theme === 'dark' ? 'text-gray-400' : 'text-white',
    inputBg: theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-white border-gray-300 text-[#1e3040]',
    blobColor: theme === 'dark' ? 'bg-[#00EAEA]/10' : 'bg-[#00EAEA]/8',
    tabActive: theme === 'dark' ? 'bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] text-[#192429]' : 'bg-[#1e3040] text-white',
    tabInactive: theme === 'dark' ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-[#5a7080] hover:text-[#1e3040] hover:bg-gray-100',
  };

  const currentOffice = officesMap[activeOffice] || officesMap[officeKeys[0]] || {};
  const lat = toCoordinate(currentOffice.lat || (currentOffice.mapCoords || '0,0').split(',')[0]);
  const lng = toCoordinate(currentOffice.lng || (currentOffice.mapCoords || '0,0').split(',')[1]);

  const departments = cmsPage?.departments || [];
  const contactData = cmsPage?.contact_form;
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
  const leadDirectionOptions = getLeadDirectionOptions(cmsHome);

  if (officesLoading || pageLoading || homeLoading) {
    return <LoadingSpinner />;
  }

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
        source: 'contacts-page',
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

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 selection:text-[#192429] overflow-x-hidden transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>
      
      {/* --- NAVIGATION --- */}
      <Navigation theme={theme} />

      {/* --- HERO SECTION --- */}
      <PageHero
        locale={locale}
        breadcrumbItems={[{ label: cmsPage?.pageName || cmsPage?.hero?.breadcrumb || '' }]}
        eyebrow={cmsPage?.hero?.badgeText || ''}
        title={cmsPage?.hero?.title || ''}
        titlePrimary={cmsPage?.hero?.titlePrimary}
        titleAccent={cmsPage?.hero?.titleAccent}
        description={cmsPage?.hero?.subtitle || ''}
      >
        {officeKeys.length > 0 && (
          <div className="-mx-1 overflow-x-auto no-scrollbar">
            <div className={`inline-flex min-w-max p-1 rounded-full border shadow-sm ${theme === 'dark' ? 'border-white/10 bg-black/40' : 'border-gray-200 bg-white/80 backdrop-blur-sm'}`}>
              {officeKeys.map((key) => (
                <button
                  key={key}
                  onClick={() => {
                    hasUserSelectedOfficeRef.current = true;
                    setActiveTab(key);
                  }}
                  className={`px-5 sm:px-8 py-3 rounded-full text-sm font-bold transition-all whitespace-nowrap ${activeOffice === key ? themeStyles.tabActive : themeStyles.tabInactive}`}
                >
                  {officesMap[key].city}
                </button>
              ))}
            </div>
          </div>
        )}
      </PageHero>

      {/* --- MAIN CONTACTS BLOCK --- */}
      <section className="pb-24">
         <div className="container mx-auto px-6">
          <div className={`rounded-3xl border overflow-hidden flex flex-col lg:flex-row lg:min-h-[420px] ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
               
               {/* Left: Info */}
            <div className="p-10 lg:w-[40%] xl:w-[38%] flex flex-col justify-center">
                  <div>
                  <h3 className={`text-2xl font-bold mb-6 ${themeStyles.text}`}>{currentOffice.city || ''}</h3>
                    <div className="space-y-6">
                      <div className="flex items-start gap-4">
                        <MapPin className="text-[#00EAEA] mt-1" size={24} />
                        <div>
                      <div className={`font-medium ${themeStyles.text}`}>{currentOffice.address || ''}</div>
                      <div className={`text-sm ${themeStyles.textMuted}`}>{currentOffice.addressDetails || ''}</div>
                        </div>
                      </div>
                        <div className="flex items-start gap-4">
                           <Phone className="text-[#00EAEA] mt-1" size={24} />
                           <div>
                        <div className={`font-medium ${themeStyles.text}`}>{currentOffice.phone || ''}</div>
                        <div className={`text-sm ${themeStyles.textMuted}`}>{currentOffice.workHours || ''}</div>
                           </div>
                        </div>
                        <div className="flex items-start gap-4">
                           <Mail className="text-[#00EAEA] mt-1" size={24} />
                           <div>
                        <div className={`font-medium ${themeStyles.text}`}>{currentOffice.email || ''}</div>
                           </div>
                        </div>
                     </div>
                  </div>

               </div>

               {/* Right: Map */}
               <div className="lg:w-[60%] xl:w-[62%] min-h-[320px] lg:min-h-[420px] rounded-2xl overflow-hidden shadow-lg">
                  <MapContainer 
                    key={`${lat}-${lng}`}
                    center={[lat, lng]} 
                    zoom={13} 
                    style={{ height: '100%', width: '100%' }}
                    className="z-10"
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <Marker position={[lat, lng]}>
                      <Popup>
                        <div className="text-sm font-semibold">
                          <div className="mb-1">{currentOffice.city || ''}</div>
                          <div className="text-xs">{currentOffice.address || ''}</div>
                          <div className="text-xs font-medium mt-1">{currentOffice.phone || ''}</div>
                        </div>
                      </Popup>
                    </Marker>
                  </MapContainer>
               </div>
            </div>
         </div>
      </section>

      {/* --- SUPPORT & SALES GRID --- */}
      {departments.length > 0 && (
        <section className="pb-24">
            <div className="container mx-auto px-4 sm:px-6">
              <div className="grid md:grid-cols-2 gap-8">
                 {departments.map((dept, idx) => {
                   const IconComponent = ICON_MAP[dept.icon] || MessageSquare;
                   return (
                     <div key={idx} className={`p-8 rounded-3xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
                        <div className="w-12 h-12 rounded-xl bg-[#00EAEA]/10 text-[#00EAEA] flex items-center justify-center mb-6">
                           <IconComponent size={24} />
                        </div>
                        <h3 className={`text-xl font-bold mb-2 ${themeStyles.text}`}>{dept.title || ''}</h3>
                        <p className={`mb-6 ${themeStyles.textMuted}`}>{dept.description || ''}</p>
                        <div className="flex gap-6">
                           {dept.email && (
                             <a href={`mailto:${dept.email}`} className="text-[#00EAEA] font-bold hover:underline">{dept.email}</a>
                           )}
                           {dept.phone && (
                             <a href={`tel:${dept.phone.replace(/[^+\d]/g, '')}`} className="text-[#00EAEA] font-bold hover:underline">{dept.phone}</a>
                           )}
                        </div>
                     </div>
                   );
                 })}
              </div>
           </div>
        </section>
      )}

      {/* --- CONTACT FORM --- */}
      <section ref={formRef} className="py-24 relative">
        <div className={`absolute inset-0 -z-10 ${theme === 'dark' ? 'bg-[#00EAEA]/5' : 'bg-[#00EAEA]/5'}`}></div>
        <div className="container mx-auto px-6">
          <div className={`rounded-3xl p-8 md:p-16 border shadow-2xl relative overflow-hidden ${theme === 'dark' ? 'bg-[#192429]/80 border-white/10 shadow-black/50' : 'bg-white border-gray-200 shadow-[#324752]/10'}`}>
            <div className="grid lg:grid-cols-2 gap-16 relative z-10">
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

              <form onSubmit={handleLeadSubmit} className={`space-y-4 p-8 rounded-2xl border ${theme === 'dark' ? 'bg-black/20 border-white/5' : 'bg-gray-50 border-[#EFF0F1]'}`}>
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
                <button disabled={leadStatus.loading} type="submit" className="w-full bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] disabled:opacity-60 disabled:cursor-not-allowed text-[#192429] font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 mt-6">
                  <Send size={18} />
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

      {/* --- FOOTER COMPONENT --- */}
      <Footer theme={theme} />
    </div>
  );
};

export default ContactsPage;
