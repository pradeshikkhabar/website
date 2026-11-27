import { MotionConfig } from 'motion/react';
import { AnimatedRouteOutlet } from '../motion/AnimatedRouteOutlet';
import { ScrollManager } from '../motion/ScrollManager';
import { ScrollToTopButton } from '../motion/ScrollToTopButton';
import { BreakingNewsTicker } from './BreakingNewsTicker';
import { Footer } from './Footer';
import { Header } from './Header';
import { TopInfoBar } from './TopInfoBar';

export function Layout() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-white text-[#252525]">
        <ScrollManager />

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#C62828] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          मुख्य सामग्रीमा जानुहोस्
        </a>

        <TopInfoBar />
        <Header />
        <BreakingNewsTicker />

        <main id="main-content" className="flex-1 overflow-x-clip">
          <AnimatedRouteOutlet />
        </main>

        <Footer />
        <ScrollToTopButton />
      </div>
    </MotionConfig>
  );
}
