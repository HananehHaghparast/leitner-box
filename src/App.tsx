import { lazy, Suspense } from 'react';
import { EmptyState } from './components/EmptyState';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useRoute, type Route } from './router';
import { StoreProvider, useStore } from './state/store';

const AllCardsPage = lazy(() => import('./pages/AllCardsPage').then((m) => ({ default: m.AllCardsPage })));
const DeckPage = lazy(() => import('./pages/DeckPage').then((m) => ({ default: m.DeckPage })));
const DecksPage = lazy(() => import('./pages/DecksPage').then((m) => ({ default: m.DecksPage })));
const QuizPage = lazy(() => import('./pages/QuizPage').then((m) => ({ default: m.QuizPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const StudyPage = lazy(() => import('./pages/StudyPage').then((m) => ({ default: m.StudyPage })));

const NAV: { href: string; label: string; match: Route['name'][] }[] = [
  { href: '#/', label: 'مجموعه‌ها', match: ['decks', 'deck', 'study', 'quiz'] },
  { href: '#/cards', label: 'همه کارت‌ها', match: ['cards'] },
  { href: '#/settings', label: 'تنظیمات', match: ['settings'] },
];

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case 'decks':
      return <DecksPage />;
    case 'deck':
      return <DeckPage deckId={route.id} />;
    case 'study':
      return <StudyPage deckId={route.deckId} />;
    case 'quiz':
      return <QuizPage deckId={route.deckId} />;
    case 'cards':
      return <AllCardsPage />;
    case 'settings':
      return <SettingsPage />;
    case 'notFound':
      return (
        <EmptyState>
          صفحه پیدا نشد. <a href="#/">بازگشت</a>
        </EmptyState>
      );
  }
}

function Shell() {
  const route = useRoute();
  const { warning, saveFailed, dismissWarning } = useStore();
  return (
    <>
      <header className="topbar">
        <strong>جعبه لایتنر</strong>
        <nav>
          {NAV.map((item) => (
            <a key={item.href} href={item.href} aria-current={item.match.includes(route.name) ? 'page' : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="container">
        {warning !== null && (
          <div className="banner warn" role="alert">
            <span>{warning}</span>
            <button className="btn small" onClick={dismissWarning}>
              بستن
            </button>
          </div>
        )}
        {saveFailed && (
          <div className="banner bad" role="alert">
            ذخیره در حافظه مرورگر ناموفق بود؛ تغییرات ممکن است پس از بستن صفحه از بین بروند.
          </div>
        )}
        <ErrorBoundary resetKey={window.location.hash}>
          <Suspense fallback={<EmptyState>در حال بارگذاری…</EmptyState>}>
            <Page route={route} />
          </Suspense>
        </ErrorBoundary>
      </main>
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
