import assert from 'node:assert/strict';
import { test } from 'vitest';
import { cloudBoardFailureEvent, mayReportCloudBoardFailure } from './cloud-monitoring-event.js';

const approvedCloud = { status: 500, hosted: true, enabled: true, dsn: 'app-dsn', production: true, https: true };

test('cloud error reports require HTTPS, explicit configuration and a hosted staff 5xx response', () => {
  assert.equal(mayReportCloudBoardFailure(approvedCloud), true);
  for (const flag of Object.keys(approvedCloud)) {
    assert.equal(mayReportCloudBoardFailure({ ...approvedCloud, [flag]: undefined }), false, flag);
  }
  assert.equal(mayReportCloudBoardFailure({ ...approvedCloud, dsn: ' ' }), false);
  for (const status of [0, 200, 400, 401, 403, 404, 409, 499, 600]) {
    assert.equal(mayReportCloudBoardFailure({ ...approvedCloud, status }), false, String(status));
  }
});

test('the event never contains source errors or private application data', () => {
  const event = cloudBoardFailureEvent({ event_id: 'test', timestamp: 1, message: 'private',
    exception: { value: 'private member' }, extra: { goal: 'private' }, request: { url: 'private' },
    user: { email: 'private' }, server_name: 'private', breadcrumbs: [{ message: 'private' }] }, 'staging');
  assert.deepEqual(event, { event_id: 'test', timestamp: 1, platform: 'javascript', level: 'error',
    message: 'Staff cloud board request failed', environment: 'staging', fingerprint: ['axe-lane-command-center', 'cloud-staff-server-error'] });
});
