import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WaitlistPage } from './components/WaitlistPage';
import { AdminDashboard } from './components/AdminDashboard';

type RouteView = 'waitlist' | 'admin';

function resolveInitialRoute(): RouteView {
  if (typeof window === 'undefined') return 'waitlist';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith('/admin') || hash === '#/admin') {
    return 'admin';
  }
  return 'waitlist';
}

export default function App() {
  const [route, setRoute] = useState<RouteView>(resolveInitialRoute);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveInitialRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (next: RouteView) => {
    const targetPath = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        {route === 'admin' ? (
          <AdminDashboard onBackToWaitlist={() => navigateTo('waitlist')} />
        ) : (
          <WaitlistPage onNavigateAdmin={() => navigateTo('admin')} />
        )}
      </MotionConfig>
    </ErrorBoundary>
  );
}
