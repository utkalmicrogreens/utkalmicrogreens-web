import test from 'node:test';
import assert from 'node:assert/strict';
import { notificationSettings, processNotification } from './worker.ts';

test('worker requires POST, an internal credential and a configured sender', () => {
  const call = (method, headers, env) => notificationSettings(new Request('http://localhost',{method,headers}),name=>env[name]);
  const secret = { NOTIFICATION_WORKER_SECRET: 'fixture' };
  const headers = { 'x-worker-secret':'fixture' };
  assert.equal(call('GET',{},secret).status,405);
  assert.equal(call('POST',{},secret).status,403);
  assert.equal(call('POST',headers,{}).status,403);
  assert.equal(call('POST',headers,secret).status,503);
  assert.equal(call('POST',headers,{...secret,RESEND_API_KEY:'fixture',RESEND_FROM_EMAIL:'test@example.test',OWNER_ALERT_EMAIL:'farm@example.test'}).staff,'farm@example.test');
});

test('missing record or invalid buyer address cannot mark or send a message', async () => {
  for (const record of [null, {email:'invalid'}]) {
    const unexpected = () => assert.fail('unexpected delivery');
    await assert.rejects(processNotification({record,audience:'buyer'},'staff@example.test',unexpected,unexpected),/unavailable|Invalid recipient/);
  }
});
