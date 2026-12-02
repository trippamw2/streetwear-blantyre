import { Component, StrictMode, Suspense, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { IS_LF_SITE } from "@/lib/brandSite";
import "./index.css";

const LoadingSpinner = () => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
  }}>
    <div style={{
      width: 40,
      height: 40,
      border: '3px solid rgba(255,255,255,0.3)',
      borderTopColor: 'white',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite',
    }} />
    <style>{`
      @keyframes spin { to { transform: rotate(360deg); } }
    `}</style>
  </div>
);

const LakeFreshLoading = () => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: '#EAF6FB',
  }}>
    <img
      src="/brand/lake-fresh/icon.png"
      alt="Lake Fresh Fish Mart"
      style={{ width: 180, maxWidth: '60vw', height: 'auto', objectFit: 'contain' }}
    />
  </div>
);

const LoadingFallback = () => (IS_LF_SITE ? <LakeFreshLoading /> : <LoadingSpinner />);

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    void import("@/lib/sentry")
      .then(({ captureException }) => captureException(error, { componentStack: info.componentStack }))
      .catch(() => {
        // Monitoring must never break the fallback UI.
      });
  }

  render() {
    if (this.state.hasError) {
      return <p>Something went wrong. Please refresh.</p>;
    }
    return this.props.children;
  }
}

const AppWrapper = () => {
  return (
    <StrictMode>
      <AppErrorBoundary>
        <Suspense fallback={<LoadingFallback />}>
          <App />
        </Suspense>
      </AppErrorBoundary>
    </StrictMode>
  );
};

const container = document.getElementById("root");

if (!container) {
  throw new Error("Root element not found");
}

const root = createRoot(container);
root.render(<AppWrapper />);

// The offline shell is Lake Fresh only. Streetwear keeps its current behavior.
if (IS_LF_SITE && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline support is optional; never block the storefront if it fails.
    });
  });
}

// Start error monitoring after the page is interactive so the Sentry SDK never
// competes with the storefront's first paint on mobile data.
const startMonitoring = () => {
  void import("@/lib/sentry")
    .then(({ initSentry }) => initSentry())
    .catch(() => {
      // Monitoring is optional; never block the storefront if it fails.
    });
};

const scheduleMonitoring = () => {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(startMonitoring, { timeout: 2000 });
  } else {
    window.setTimeout(startMonitoring, 200);
  }
};

if (document.readyState === "complete") {
  scheduleMonitoring();
} else {
  window.addEventListener("load", scheduleMonitoring, { once: true });
}
