import React, { useRef, useState } from 'react';
import Navigation from '../components/Navigation';
import { useTheme } from '../contexts/ThemeContext.jsx';
import Footer from '../components/Footer';
import LoadingSpinner from '../components/LoadingSpinner';
import { PageHero } from '../components/ParticleBackground';
import { useStrapiData } from '../hooks/useStrapiData';
import { useLocale } from '../hooks/useLocale';
import { getAboutPage, getVacancies } from '../lib/api';
import {
  ChevronRight,
  Globe,
  Zap,
  Award,
  MapPin,
  Briefcase,
  GraduationCap,
  Users,
  Rocket,
  Upload,
  Clock,
} from 'lucide-react';

const BENEFIT_ICONS = {
  academy: GraduationCap,
  globe: Globe,
  innovation: Zap,
  career: Rocket,
  award: Award,
  comfort: Briefcase,
};

const HR_STAT_ACCENTS = {
  teal: 'text-[#00EAEA]',
  purple: 'text-[#A970FF]',
  green: 'text-green-500',
};

const AboutPage = () => {
  const { theme } = useTheme();
  const [openVacancy, setOpenVacancy] = useState(null);

  const [formData, setFormData] = useState({ firstName: '', lastName: '', email: '', phone: '', resumeLink: '' });
  const [resumeFile, setResumeFile] = useState(null);
  const [formStatus, setFormStatus] = useState('idle'); // idle | loading | success | error
  const [formError, setFormError] = useState('');
  const resumeInputRef = useRef(null);

  const handleResumeFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    const isAllowedType = allowedTypes.includes(file.type) || /\.(pdf|doc|docx)$/i.test(file.name);
    if (!isAllowedType) {
      setFormError('Разрешены только PDF, DOC и DOCX файлы.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError('Файл слишком большой. Максимум 5MB.');
      event.target.value = '';
      return;
    }

    setFormError('');
    setResumeFile(file);
  };

  const handleApplicationSubmit = async (e) => {
    e.preventDefault();
    setFormStatus('loading');
    setFormError('');
    try {
      const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || '';
      const hasFile = Boolean(resumeFile);
      let body;
      let headers;

      if (hasFile) {
        const form = new FormData();
        form.append('firstName', formData.firstName);
        form.append('lastName', formData.lastName);
        form.append('email', formData.email);
        form.append('phone', formData.phone);
        form.append('resumeLink', formData.resumeLink);
        form.append('resumeFile', resumeFile);
        body = form;
      } else {
        headers = { 'Content-Type': 'application/json' };
        body = JSON.stringify(formData);
      }

      const res = await fetch(`${STRAPI_URL}/api/application/submit`, {
        method: 'POST',
        headers,
        body,
      });

      if (!res.ok) throw new Error('Server error');
      setFormStatus('success');
      setFormData({ firstName: '', lastName: '', email: '', phone: '', resumeLink: '' });
      setResumeFile(null);
      if (resumeInputRef.current) {
        resumeInputRef.current.value = '';
      }
    } catch {
      setFormStatus('error');
      setFormError('Ошибка отправки. Пожалуйста, попробуйте позже.');
    }
  };

  const { locale } = useLocale();
  const { data: cmsAbout, loading: aboutLoading } = useStrapiData(() => getAboutPage(locale), [locale]);
  const { data: cmsVacancies, loading: vacanciesLoading } = useStrapiData(() => getVacancies(locale), [locale]);

  const vacanciesList = Array.isArray(cmsVacancies)
    ? cmsVacancies.map((vacancy) => ({
        id: vacancy.id,
        title: vacancy.title || '',
        department: vacancy.department || '',
        location: vacancy.location || '',
        experience: vacancy.experience || '',
        tags: Array.isArray(vacancy.tags) ? vacancy.tags : [],
        description: vacancy.description || '',
        requirements: Array.isArray(vacancy.requirements) ? vacancy.requirements : [],
      }))
    : [];

  const hrBrand = cmsAbout?.hrBrand || {};
  const benefits = cmsAbout?.benefits || {};
  const vacanciesBlock = cmsAbout?.vacanciesBlock || {};
  const applicationForm = cmsAbout?.applicationForm || {};

  const hrBrandBody = typeof hrBrand.paragraphs === 'string'
    ? hrBrand.paragraphs
    : Array.isArray(hrBrand.paragraphs)
      ? hrBrand.paragraphs.filter(Boolean).map((paragraph) => `<p>${paragraph}</p>`).join('')
      : '';
  const hrStats = Array.isArray(hrBrand.stats) ? hrBrand.stats : [];
  const benefitItems = Array.isArray(benefits.items) ? benefits.items : [];

  const themeStyles = {
    bg: theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]',
    text: theme === 'dark' ? 'text-white' : 'text-[#1e3040]',
    textMuted: theme === 'dark' ? 'text-gray-400' : 'text-[#5a7080]',
    cardBg: theme === 'dark' ? 'bg-[#192429]/80' : 'bg-white',
    cardBorder: theme === 'dark' ? 'border-white/10' : 'border-gray-200',
    inputBg: theme === 'dark' ? 'bg-black/20 border-white/10 text-white' : 'bg-white border-gray-300 text-[#1e3040]',
  };

  const heroPrimary = cmsAbout?.hero?.titlePrimary || '';
  const heroAccent = cmsAbout?.hero?.titleAccent || '';

  if (aboutLoading || vacanciesLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className={`min-h-screen font-sans selection:bg-[#00EAEA]/20 selection:text-[#192429] overflow-x-hidden transition-colors duration-500 ${themeStyles.bg} ${themeStyles.text}`}>
      <Navigation theme={theme} />

      <PageHero
        locale={locale}
        breadcrumbItems={[{ label: cmsAbout?.pageName || '' }]}
        eyebrow={cmsAbout?.hero?.badgeText || ''}
        title={(
          <>
            {heroPrimary}
            {heroAccent && (
              <>
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00EAEA] to-[#00A8B5]">
                  {heroAccent}
                </span>
              </>
            )}
          </>
        )}
        description={cmsAbout?.hero?.subtitle || ''}
      />

      <section className="py-6">
        <div className="container mx-auto px-4 sm:px-6">
          <div className={`rounded-3xl p-8 md:p-16 border flex flex-col lg:flex-row items-center gap-16 ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
            <div className="lg:w-1/2">
              {hrBrand.badgeText && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00EAEA]/10 text-[#00A8B5] text-xs font-bold mb-6">
                  <Users size={14} /> {hrBrand.badgeText}
                </div>
              )}
              {hrBrand.heading && (
                <h2 className={`text-3xl md:text-4xl font-bold mb-6 ${themeStyles.text}`}>
                  {hrBrand.heading}
                </h2>
              )}
              <div className={`space-y-6 text-lg ${themeStyles.textMuted}`}>
                {hrBrandBody && <div className="space-y-6" dangerouslySetInnerHTML={{ __html: hrBrandBody }} />}
              </div>
            </div>
            <div className="lg:w-1/2">
              <div className="grid grid-cols-2 gap-4">
                {hrStats.map((stat, index) => (
                  <div
                    key={index}
                    className={`p-6 rounded-2xl ${stat.fullWidth ? 'col-span-2' : ''} ${theme === 'dark' ? 'bg-white/5' : 'bg-[#EFF0F1]'}`}
                  >
                    <div className={`text-4xl font-bold mb-2 ${HR_STAT_ACCENTS[stat.accent] || HR_STAT_ACCENTS.teal}`}>
                      {stat.value}
                    </div>
                    <div className="text-sm font-medium opacity-70">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container mx-auto px-4 sm:px-6">
          {benefits.heading && <h2 className={`text-3xl font-bold mb-12 text-center ${themeStyles.text}`}>
            {benefits.heading}
          </h2>}
          <div className="grid md:grid-cols-3 gap-8">
            {benefitItems.map((item, index) => {
              const Icon = BENEFIT_ICONS[item.iconKey] || Zap;
              return (
                <div key={index} className={`p-8 rounded-2xl border hover:-translate-y-1 transition-transform duration-300 ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 ${theme === 'dark' ? 'bg-[#00EAEA]/10 text-[#00EAEA]' : 'bg-[#00EAEA]/10 text-[#00EAEA]'}`}>
                    <Icon size={24} />
                  </div>
                  <h3 className={`text-xl font-bold mb-3 ${themeStyles.text}`}>{item.title || ''}</h3>
                  <p className={`text-sm ${themeStyles.textMuted}`}>{item.description || ''}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="vacancies" className={`py-24 ${theme === 'dark' ? 'bg-[#192429]' : 'bg-[#EFF0F1]'}`}>
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            {vacanciesBlock.heading && <h2 className={`text-3xl font-bold mb-4 ${themeStyles.text}`}>
              {vacanciesBlock.heading}
            </h2>}
            {vacanciesBlock.subheading && <p className={themeStyles.textMuted}>
              {vacanciesBlock.subheading}
            </p>}
          </div>

          <div className="max-w-4xl mx-auto space-y-4">
            {vacanciesList.length > 0 ? (
              vacanciesList.map((vacancy) => (
                <div key={vacancy.id} className={`rounded-2xl border overflow-hidden transition-all ${themeStyles.cardBg} ${themeStyles.cardBorder} ${openVacancy === vacancy.id ? 'ring-2 ring-[#00EAEA]' : ''}`}>
                  <button
                    onClick={() => setOpenVacancy(openVacancy === vacancy.id ? null : vacancy.id)}
                    className="w-full p-6 flex items-center justify-between text-left"
                  >
                    <div>
                      <h3 className={`text-xl font-bold ${themeStyles.text}`}>{vacancy.title}</h3>
                      <div className="flex gap-4 mt-2 text-sm text-gray-500 flex-wrap">
                        <span className="flex items-center gap-1"><Briefcase size={14} /> {vacancy.department}</span>
                        <span className="flex items-center gap-1"><MapPin size={14} /> {vacancy.location}</span>
                        <span className="flex items-center gap-1"><Clock size={14} /> {vacancy.experience}</span>
                      </div>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {vacancy.tags.map((tag, index) => (
                          <span key={index} className={`text-xs px-2 py-0.5 rounded ${theme === 'dark' ? 'bg-[#00EAEA]/10 text-[#00EAEA]' : 'bg-[#00EAEA]/10 text-[#00EAEA]'}`}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className={`p-2 rounded-full transition-transform ${openVacancy === vacancy.id ? 'rotate-180 bg-[#00EAEA]/20 text-[#00EAEA]' : 'bg-[#EFF0F1] text-gray-500'}`}>
                      <ChevronRight size={20} />
                    </div>
                  </button>

                  {openVacancy === vacancy.id && (
                    <div className={`px-6 pb-8 border-t ${theme === 'dark' ? 'border-white/10' : 'border-[#EFF0F1]'}`}>
                      <div className={`mt-6 mb-6 text-sm leading-relaxed ${themeStyles.textMuted}`}>
                        <div className="mb-4" dangerouslySetInnerHTML={{ __html: vacancy.description }} />
                        {vacancy.requirements.length > 0 && (
                          <>
                            <strong className={`block mb-2 ${themeStyles.text}`}>
                              {vacanciesBlock.requirementsLabel || ''}
                            </strong>
                            <ul className="list-disc pl-5 space-y-1">
                              {vacancy.requirements.map((requirement, index) => (
                                <li key={index}>{requirement}</li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>
                      <a href="#apply" className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] text-[#192429] font-bold rounded-lg transition-colors">
                        {vacanciesBlock.applyLabel || ''}
                      </a>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className={`rounded-2xl border p-8 text-center ${themeStyles.cardBg} ${themeStyles.cardBorder}`}>
                <p className={themeStyles.textMuted}>{vacanciesBlock.emptyStateText || ''}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="apply" className="py-24 relative">
        <div className={`absolute inset-0 -z-10 ${theme === 'dark' ? 'bg-[#00EAEA]/10' : 'bg-[#00EAEA]/10'}`}></div>
        <div className="container mx-auto px-4 sm:px-6">
          <div className={`max-w-4xl mx-auto rounded-3xl p-8 md:p-12 border shadow-2xl ${theme === 'dark' ? 'bg-[#192429]/80 border-white/10' : 'bg-white border-gray-200'}`}>
            {applicationForm.heading && <h2 className={`text-3xl font-bold mb-2 text-center ${themeStyles.text}`}>
              {applicationForm.heading}
            </h2>}
            {applicationForm.subheading && <p className={`text-center mb-8 ${themeStyles.textMuted}`}>
              {applicationForm.subheading}
            </p>}

            {formStatus === 'success' ? (
              <div className="py-12 text-center">
                <div className="text-[#00EAEA] text-5xl mb-4">✓</div>
                {applicationForm.successHeading && <h3 className={`text-xl font-bold mb-2 ${themeStyles.text}`}>
                  {applicationForm.successHeading}
                </h3>}
                {applicationForm.successText && <p className={themeStyles.textMuted}>
                  {applicationForm.successText}
                </p>}
                <button
                  onClick={() => setFormStatus('idle')}
                  className="mt-6 px-6 py-2 border border-[#00EAEA] text-[#00EAEA] rounded-lg hover:bg-[#00EAEA]/10 transition-colors"
                >
                  Отправить ещё одну заявку
                </button>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleApplicationSubmit}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>
                      {applicationForm.nameLabel || ''}
                    </label>
                    <input
                      type="text"
                      placeholder={applicationForm.namePlaceholder || ''}
                      value={formData.firstName}
                      onChange={(e) => setFormData((p) => ({ ...p, firstName: e.target.value }))}
                      required
                      className={`w-full rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>
                      {applicationForm.surnameLabel || ''}
                    </label>
                    <input
                      type="text"
                      placeholder={applicationForm.surnamePlaceholder || ''}
                      value={formData.lastName}
                      onChange={(e) => setFormData((p) => ({ ...p, lastName: e.target.value }))}
                      required
                      className={`w-full rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>
                    {applicationForm.emailLabel || ''}
                  </label>
                  <input
                    type="email"
                    placeholder={applicationForm.emailPlaceholder || ''}
                    value={formData.email}
                    onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                    required
                    className={`w-full rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>
                    {applicationForm.phoneLabel || ''}
                  </label>
                  <input
                    type="tel"
                    placeholder={applicationForm.phonePlaceholder || ''}
                    value={formData.phone}
                    onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                    className={`w-full rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ml-1 ${themeStyles.textMuted}`}>
                    {applicationForm.resumeLabel || ''}
                  </label>
                  <input
                    type="url"
                    placeholder={applicationForm.resumePlaceholder || ''}
                    value={formData.resumeLink}
                    onChange={(e) => setFormData((p) => ({ ...p, resumeLink: e.target.value }))}
                    className={`w-full rounded-lg px-4 py-3 shadow-sm outline-none border-2 border-transparent focus:border-[#00EAEA] ${themeStyles.inputBg}`}
                  />
                </div>

                <div
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${theme === 'dark' ? 'border-white/20 hover:border-[#00EAEA] hover:bg-white/5' : 'border-gray-300 hover:border-[#00EAEA] hover:bg-[#00EAEA]/10'}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => resumeInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      resumeInputRef.current?.click();
                    }
                  }}
                >
                  <input
                    ref={resumeInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="hidden"
                    onChange={handleResumeFileChange}
                  />
                  <Upload className="mx-auto mb-2 text-gray-400" size={24} />
                  <p className={`text-sm ${themeStyles.textMuted}`}>
                    {resumeFile ? `Выбран файл: ${resumeFile.name}` : (applicationForm.uploadText || '')}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{applicationForm.uploadHint || ''}</p>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={formStatus === 'loading'}
                    className="w-full bg-gradient-to-r from-[#00EAEA] to-[#00A8B5] hover:from-[#00D4D4] hover:to-[#009AA6] disabled:opacity-60 text-[#192429] font-bold py-4 rounded-lg shadow-lg transition-all"
                  >
                    {formStatus === 'loading' ? 'Отправка...' : (applicationForm.submitLabel || '')}
                  </button>
                  {formError && (
                    <p className="text-red-400 text-sm text-center mt-3">{formError}</p>
                  )}
                  <p className={`text-xs text-center mt-4 ${themeStyles.textMuted}`}>
                    {applicationForm.privacyText || ''}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      <Footer theme={theme} />
    </div>
  );
};

export default AboutPage;
