import type { OAuth2StateData, OAuth2StateStore } from '../../application/ports/oauth2-state-store.js';

export class InMemoryOAuth2StateStore implements OAuth2StateStore {
  private readonly states = new Map<string, OAuth2StateData>();

  public save(state: string, data: OAuth2StateData): Promise<void> {
    this.cleanup();
    this.states.set(state, data);

    return Promise.resolve();
  }

  public consume(state: string): Promise<OAuth2StateData | null> {
    this.cleanup();

    const data = this.states.get(state) ?? null;

    if (data) {
      this.states.delete(state);
    }

    return Promise.resolve(data);
  }

  private cleanup(): void {
    const now = Date.now();

    for (const [state, data] of this.states.entries()) {
      if (data.expiresAt.getTime() <= now) {
        this.states.delete(state);
      }
    }
  }
}
