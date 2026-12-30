import { cloudBoardFailureEvent, mayReportCloudBoardFailure } from './cloud-monitoring-event.js';

let reportedInThisPage = false;

export function reportCloudBoardFailure(status) {
  const dsn = import.meta.env.VITE_AXE_STAFF_SENTRY_DSN?.trim();
  if (!mayReportCloudBoardFailure({
    status,
    hosted: import.meta.env.VITE_AXE_CLOUD_BOARD === 'true',
    enabled: import.meta.env.VITE_AXE_STAFF_SENTRY_ENABLED === 'true',
    dsn,
    production: import.meta.env.PROD,
    https: typeof window !== 'undefined' && window.location.protocol === 'https:',
  }) || reportedInThisPage) return;
  reportedInThisPage = true;
  void import('@sentry/browser').then(({ init, captureEvent }) => {
    const environment = import.meta.env.VITE_AXE_STAFF_SENTRY_ENVIRONMENT || 'production';
    init({ dsn, environment, defaultIntegrations: false, sendDefaultPii: false,
      enableLogs: false, tracesSampleRate: 0,
      beforeSend: (event) => cloudBoardFailureEvent(event, environment) });
    captureEvent(cloudBoardFailureEvent({}, environment));
  }).catch(() => { /* Reporting must not disturb the staff board error UI. */ });
}
