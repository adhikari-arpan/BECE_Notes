import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import App, { preloadRoute } from "./App.tsx";
import "./index.css";
import "./firebase";
import { startVisitTracking } from "./content/visits";
import { startThemeSync } from "./content/theme";
import { CookieBanner } from "./components/CookieBanner";

startThemeSync();
// Visit counters (tiny requests) start after the page has fully loaded and the browser is idle.
const startCounters = () =>
  'requestIdleCallback' in window ? window.requestIdleCallback(startVisitTracking, { timeout: 3000 }) : setTimeout(startVisitTracking, 1500);
if (document.readyState === 'complete') startCounters();
else window.addEventListener('load', startCounters, { once: true });

// Every page arrives already drawn (plugins/prerender.ts). The app loads this page's code first and then
// replaces the HTML with the same page in one step, so there's no loading spinner or flash in between.
const currentPath = () => {
  try {
    return decodeURIComponent(window.location.pathname.slice(import.meta.env.BASE_URL.length - 1));
  } catch {
    return window.location.pathname;
  }
};
void preloadRoute(currentPath()).then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
      <CookieBanner />
      <Analytics />
      <SpeedInsights />
    </StrictMode>,
  );
});
