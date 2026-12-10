import { describe, expect, it } from 'vitest';
import { allowedImageCount, sizeForRatio } from './image-studio';

describe('image studio limits', () => {
  it('caps starter at 2 per request', () => expect(allowedImageCount('starter', 4, 0)).toBe(2));
  it('allows pro 4 per request', () => expect(allowedImageCount('pro', 4, 0)).toBe(4));
  it('stops starter after 10 a day', () => expect(allowedImageCount('starter', 2, 10)).toBe(0));
  it('only fills what remains today', () => expect(allowedImageCount('pro', 4, 98)).toBe(2));
  it('maps portrait ratio', () => expect(sizeForRatio('9:16')).toBe('1024x1536'));
  it('maps wide ratio', () => expect(sizeForRatio('16:9')).toBe('1536x1024'));
});
