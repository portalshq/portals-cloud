import {afterEach, expect, it, vi} from 'vitest';
import {postBrowserEvent} from '../src/browser.js';

afterEach(() => vi.unstubAllGlobals());

it('respects consent and sends only to the host endpoint', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(null, {status: 204}));
  vi.stubGlobal('fetch', fetch);
  const event = {endpoint: '/api/analytics/track', event: 'page_viewed', properties: {path: '/account'}};
  await postBrowserEvent({...event, collectionAllowed: () => false});
  expect(fetch).not.toHaveBeenCalled();
  await postBrowserEvent({...event, collectionAllowed: () => true});
  expect(fetch).toHaveBeenCalledExactlyOnceWith(event.endpoint, expect.objectContaining({
    keepalive: true,
    body: JSON.stringify({event: event.event, properties: event.properties}),
  }));
  fetch.mockRejectedValueOnce(new Error('offline'));
  await expect(postBrowserEvent({...event, collectionAllowed: () => true})).resolves.toBeUndefined();
});
