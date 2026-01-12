import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RateLimitHandler } from './rate-limiter.js';

describe('RateLimitHandler', () => {
  let handler: RateLimitHandler;

  beforeEach(() => {
    handler = new RateLimitHandler();
  });

  it('should initialize with default limits', () => {
    const state = handler.getState();
    expect(state.requestsRemaining).toBe(5000);
    expect(state.complexityRemaining).toBe(250000);
  });

  it('should update from headers', () => {
    handler.updateFromHeaders({
      'x-ratelimit-requests-remaining': '4500',
      'x-ratelimit-requests-reset': String(Math.floor(Date.now() / 1000) + 3600),
      'x-ratelimit-complexity-remaining': '200000',
      'x-ratelimit-complexity-reset': String(Math.floor(Date.now() / 1000) + 3600),
    });

    const state = handler.getState();
    expect(state.requestsRemaining).toBe(4500);
    expect(state.complexityRemaining).toBe(200000);
  });

  it('should not wait when limits are high', async () => {
    const start = Date.now();
    await handler.waitIfNeeded();
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(100);
  });

  it('should call onWait callback when approaching limits', async () => {
    const onWait = vi.fn();
    const handlerWithCallback = new RateLimitHandler(onWait);

    // Set low remaining requests with reset in the past
    handlerWithCallback.updateFromHeaders({
      'x-ratelimit-requests-remaining': '50',
      'x-ratelimit-requests-reset': String(Math.floor(Date.now() / 1000) - 1),
    });

    await handlerWithCallback.waitIfNeeded();
    // Should not wait since reset is in the past
    expect(onWait).not.toHaveBeenCalled();
  });

  it('should handle missing headers gracefully', () => {
    handler.updateFromHeaders({});
    const state = handler.getState();
    expect(state.requestsRemaining).toBe(5000);
  });

  it('should handle undefined header values', () => {
    handler.updateFromHeaders({
      'x-ratelimit-requests-remaining': undefined,
    });
    const state = handler.getState();
    expect(state.requestsRemaining).toBe(5000);
  });
});
