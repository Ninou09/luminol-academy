import { describe, expect, it } from 'vitest';

import {
  isZoomParticipantLinksEnabled,
  normalizeZoomParticipantUrl,
  zoomParticipantJoinWindowEnd,
} from './zoom-participant-link';

describe('strict Zoom participant link contract', () => {
  it.each([
    ['https://zoom.us/j/123456789', 'https://zoom.us/j/123456789'],
    [
      'https://us06web.zoom.us/j/12345678901?pwd=AbC123',
      'https://us06web.zoom.us/j/12345678901?pwd=AbC123',
    ],
    [
      ' https://academy.zoom.us/j/1234567890?pwd=abc%2Fdef%3D ',
      'https://academy.zoom.us/j/1234567890?pwd=abc%2Fdef%3D',
    ],
  ])('accepts a participant meeting URI %s', (input, expected) => {
    expect(normalizeZoomParticipantUrl(input)).toBe(expected);
  });

  it.each([
    'http://zoom.us/j/123456789',
    'https://zoom.us.example.com/j/123456789',
    'https://evilzoom.us/j/123456789',
    'https://zoom.us@evil.example/j/123456789',
    'https://user:pass@zoom.us/j/123456789',
    'https://zoom.us:8443/j/123456789',
    'https://zoom.us/s/123456789',
    'https://zoom.us/start/123456789',
    'https://zoom.us/j/123456789?zak=host-token',
    'https://zoom.us/j/123456789?pwd=x&zak=host-token',
    'https://zoom.us/j/123456789?redirect=https://evil.example',
    'https://zoom.us/j/123456789?pwd=one&pwd=two',
    'https://zoom.us/j/123456789?pwd=',
    'https://zoom.us/j/123456789?pwd=%20',
    'https://zoom.us/j/123456789#host',
    'https://zoom.us/j/123456',
    'https://zoom.us/j/123456789/extra',
    'https://zoom.us/my/vanity',
    'https://zoom.us/j/123456789?pwd=a%0Ab',
    'https://zoom.us\\@evil.example/j/123456789',
    'javascript:alert(1)',
    'data:text/html,meeting',
    'https://zoom.us/j/123456789?' + 'a'.repeat(2048),
  ])('rejects unsafe or unsupported input %s', (value) => {
    expect(normalizeZoomParticipantUrl(value)).toBeNull();
  });

  it('is disabled unless explicitly enabled on the server', () => {
    expect(isZoomParticipantLinksEnabled({})).toBe(false);
    expect(
      isZoomParticipantLinksEnabled({
        LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED: 'true',
      }),
    ).toBe(false);
    expect(
      isZoomParticipantLinksEnabled({
        LUMINOL_ZOOM_PARTICIPANT_LINKS_ENABLED: '1',
      }),
    ).toBe(true);
  });

  it('opens the join window no earlier than fifteen minutes before start', () => {
    expect(
      zoomParticipantJoinWindowEnd(new Date('2026-12-26T19:00:00Z')),
    ).toEqual(new Date('2026-12-26T19:15:00Z'));
  });
});
