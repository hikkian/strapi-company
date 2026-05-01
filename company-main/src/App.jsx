import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { ThemeProvider, useTheme } from './contexts/ThemeContext.jsx';

// Импорт страниц
// Важно: указываем расширение .jsx для корректной сборки
import MainPage from './pages/MainPage.jsx';
import { CompanyChatWidget } from './pages/MainPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';

const CompanyChatWidgetThemed = () => {
  const { theme } = useTheme();
  return <CompanyChatWidget theme={theme} />;
};
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CasesPage from './pages/CasesPage.jsx';
import CaseDetailPage from './pages/CaseDetailPage.jsx';
import LibraryPage from './pages/LibraryPage.jsx';
import MediaPage from './pages/MediaPage.jsx';
import ArticlePage from './pages/ArticlePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ContactsPage from './pages/ContactsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import UniversalPage from './pages/UniversalPage.jsx';

// Компонент для автоматической прокрутки наверх при переходе на новую страницу
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const AppContent = () => {
  return (
    <>
      <ScrollToTop />

      <Routes>
        {/* Главная страница */}
        <Route path="/" element={<MainPage />} />

        {/* Раздел Продукты */}
        <Route path="/products" element={<ProductsPage />} />

        {/* Детальная страница продукта (Динамический роут) 
            Примеры ссылок: /products/citrix, /products/informatica, /products/selena */}
        <Route path="/products/:slug" element={<ProductDetailPage />} />

        {/* Кейсы и Истории успеха */}
        <Route path="/cases" element={<CasesPage />} />
        <Route path="/case/:id" element={<CaseDetailPage />} />

        {/* Библиотека знаний (White papers, презентации) */}
        <Route path="/library" element={<LibraryPage />} />

        {/* Медиа центр (Новости, блоги) */}
        <Route path="/media" element={<MediaPage />} />

        <Route path="/media/:id" element={<ArticlePage />} />

        {/* О компании и Карьера */}
        <Route path="/about" element={<AboutPage />} />

        {/* Контакты */}
        <Route path="/contacts" element={<ContactsPage />} />

        {/* Универсальные CMS-страницы (dynamic zone) */}
        <Route path="/page/:slug" element={<UniversalPage />} />

        {/* Страница 404 - Обработка всех несуществующих маршрутов */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <CompanyChatWidgetThemed />
    </>
  );
};

const App = () => {
  return (
    <ThemeProvider>
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  );
};

export default App;