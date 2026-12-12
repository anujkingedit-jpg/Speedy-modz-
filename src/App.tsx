import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ApkNestProvider } from './context/ApkNestContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { AppDetailPage } from './pages/AppDetailPage';
import { DownloadPage } from './pages/DownloadPage';
import { NewsPage } from './pages/NewsPage';
import { AccountAdminPage } from './pages/AccountAdminPage';

function RouteMetadataSync() {
  const { pathname } = useLocation();

  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${pathname}`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.content = canonicalUrl;
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <ApkNestProvider>
      <BrowserRouter>
        <RouteMetadataSync />
        <div className="flex min-h-screen flex-col bg-[#F8F9FC] text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/apps" element={<CatalogPage mode="apps" />} />
              <Route path="/games" element={<CatalogPage mode="games" />} />
              <Route path="/categories" element={<CatalogPage mode="categories" />} />
              <Route path="/app/:slug" element={<AppDetailPage />} />
              <Route path="/download/:slug" element={<DownloadPage />} />
              <Route path="/news" element={<NewsPage />} />
              <Route path="/news/:slug" element={<NewsPage />} />
              <Route path="/account" element={<AccountAdminPage />} />
              <Route path="/admin" element={<AccountAdminPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </ApkNestProvider>
  );
}
