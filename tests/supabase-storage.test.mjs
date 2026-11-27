import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { uploadImage } from '../netlify/functions/supabase-storage.mts';
import upload from '../netlify/functions/upload.mts';

const config = {
  url: 'https://example.supabase.co',
  serviceKey: 'test-secret',
};

function image(bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], type = 'image/png') {
  return new File([new Uint8Array(bytes)], 'portrait.png', { type });
}

test('uploads a valid image to the public portfolio-assets bucket and returns its URL', async () => {
  let request;
  const fetcher = async (url, options) => {
    request = { url, options };
    return new Response(JSON.stringify({ Key: 'portfolio-assets/images/test.png' }), { status: 200 });
  };
  const url = await uploadImage(image(), config, fetcher, () => 'test-id');

  assert.equal(request.url, 'https://example.supabase.co/storage/v1/object/portfolio-assets/images/test-id.png');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers.Authorization, 'Bearer test-secret');
  assert.equal(request.options.headers.apikey, 'test-secret');
  assert.equal(request.options.headers['Content-Type'], 'image/png');
  assert.equal(url, 'https://example.supabase.co/storage/v1/object/public/portfolio-assets/images/test-id.png');
});

test('rejects unsupported MIME types and spoofed image bytes', async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return new Response(null, { status: 200 }); };
  await assert.rejects(uploadImage(image([0x3c, 0x73, 0x76, 0x67], 'image/svg+xml'), config, fetcher), /Unsupported image type/);
  await assert.rejects(uploadImage(image([0x3c, 0x73, 0x76, 0x67]), config, fetcher), /Invalid image data/);
  assert.equal(calls, 0);
});

test('rejects empty and oversized files before contacting Supabase', async () => {
  const fetcher = () => { throw new Error('must not upload'); };
  await assert.rejects(uploadImage(new File([], 'empty.png', { type: 'image/png' }), config, fetcher), /empty/);
  await assert.rejects(uploadImage(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' }), config, fetcher), /under 5MB/);
});

test('requires server credentials and does not leak service errors', async () => {
  await assert.rejects(uploadImage(image(), { url: '', serviceKey: '' }), /not configured/);
  await assert.rejects(uploadImage(image(), config, async () => new Response('sensitive upstream details', { status: 403 })), /Image upload failed/);
});

test('upload endpoint requires admin authorization before accepting images', async () => {
  const originalNetlify = globalThis.Netlify;
  globalThis.Netlify = { env: { get: () => 'test-session-secret' } };
  try {
    const response = await upload(new Request('https://portfolio.test/.netlify/functions/upload', {
      method: 'POST', body: new FormData(),
    }));
    assert.equal(response.status, 401);
  } finally {
    globalThis.Netlify = originalNetlify;
  }
});

test('upload endpoint routes an authenticated image to Supabase and never exposes the service key', async () => {
  const originalNetlify = globalThis.Netlify;
  const originalFetch = globalThis.fetch;
  const secret = 'test-session-secret';
  const expiresAt = String(Date.now() + 60_000);
  const token = `${expiresAt}.${createHmac('sha256', secret).update(expiresAt).digest('hex')}`;
  const values = { SESSION_SECRET: secret, SUPABASE_URL: config.url, SUPABASE_SERVICE_ROLE_KEY: config.serviceKey };
  globalThis.Netlify = { env: { get: (name) => values[name] } };
  globalThis.fetch = async () => new Response('{}', { status: 200 });

  try {
    const form = new FormData();
    form.append('file', image());
    const response = await upload(new Request('https://portfolio.test/.netlify/functions/upload', {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form,
    }));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.match(body.url, /^https:\/\/example\.supabase\.co\/storage\/v1\/object\/public\/portfolio-assets\/images\/[-\w]+\.png$/);
    assert.doesNotMatch(JSON.stringify(body), /test-secret/);
  } finally {
    globalThis.Netlify = originalNetlify;
    globalThis.fetch = originalFetch;
  }
});

test('admin thumbnail changes update the image field used on public project pages', () => {
  const source = readFileSync(new URL('../src/pages/Admin.tsx', import.meta.url), 'utf8');
  assert.match(source, /updateEditingProject\(\{ thumbnail: url, thumbnailImage: url \}\)/);
});
