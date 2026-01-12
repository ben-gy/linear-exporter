export interface RateLimitState {
  requestsRemaining: number;
  requestsReset: number;
  complexityRemaining: number;
  complexityReset: number;
}

export class RateLimitHandler {
  private state: RateLimitState = {
    requestsRemaining: 5000,
    requestsReset: Date.now() + 3600000,
    complexityRemaining: 250000,
    complexityReset: Date.now() + 3600000,
  };

  private onWait?: (message: string, waitTime: number) => void;

  constructor(onWait?: (message: string, waitTime: number) => void) {
    this.onWait = onWait;
  }

  updateFromHeaders(headers: Record<string, string | undefined>): void {
    if (headers['x-ratelimit-requests-remaining']) {
      this.state.requestsRemaining = parseInt(headers['x-ratelimit-requests-remaining'], 10);
    }
    if (headers['x-ratelimit-requests-reset']) {
      this.state.requestsReset = parseInt(headers['x-ratelimit-requests-reset'], 10) * 1000;
    }
    if (headers['x-ratelimit-complexity-remaining']) {
      this.state.complexityRemaining = parseInt(headers['x-ratelimit-complexity-remaining'], 10);
    }
    if (headers['x-ratelimit-complexity-reset']) {
      this.state.complexityReset = parseInt(headers['x-ratelimit-complexity-reset'], 10) * 1000;
    }
  }

  async waitIfNeeded(): Promise<void> {
    // Wait if we're running low on requests
    if (this.state.requestsRemaining < 100) {
      const waitTime = Math.max(0, this.state.requestsReset - Date.now());
      if (waitTime > 0) {
        this.onWait?.(`Rate limit approaching (${this.state.requestsRemaining} requests remaining)`, waitTime);
        await this.sleep(waitTime + 1000); // Add 1s buffer
      }
    }

    // Wait if complexity is exhausted
    if (this.state.complexityRemaining < 1000) {
      const waitTime = Math.max(0, this.state.complexityReset - Date.now());
      if (waitTime > 0) {
        this.onWait?.(`Complexity limit approaching (${this.state.complexityRemaining} remaining)`, waitTime);
        await this.sleep(waitTime + 1000);
      }
    }
  }

  getState(): RateLimitState {
    return { ...this.state };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
