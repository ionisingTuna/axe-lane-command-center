const MESSAGE = 'Staff cloud board request failed';

export function mayReportCloudBoardFailure({ status, hosted, enabled, dsn, production, https }) {
  return hosted === true && Number.isInteger(status) && status >= 500 && status < 600 && enabled === true && Boolean(dsn?.trim()) && production === true && https === true;
}

export function cloudBoardFailureEvent(event, environment) {
  return { event_id: event.event_id, timestamp: event.timestamp, platform: 'javascript',
    level: 'error', message: MESSAGE, environment, fingerprint: ['axe-lane-command-center', 'cloud-staff-server-error'] };
}
