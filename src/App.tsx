import { EmptyState } from './components/EmptyState';
import { AllCardsPage } from './pages/AllCardsPage';
import { DeckPage } from './pages/DeckPage';
import { DecksPage } from './pages/DecksPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudyPage } from './pages/StudyPage';
import { useRoute, type Route } from './router';
import { StoreProvider, useStore } from './state/store';

const NAV: { href: string; label: string; match: Route['name'][] }[] = [
  { href: '#/', label: 'مجموعه‌ها', match: ['decks', 'deck', 'study'] },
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
        <Page route={route} />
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
