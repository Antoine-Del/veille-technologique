/**
 * Limiteur « une requête toutes les N ms » (sérialisé) + mise en pause après 429/403.
 */
export class IntervalRateLimiter {
  private nextSlot = 0;
  private pausedUntil = 0;
  private chain: Promise<void> = Promise.resolve();

  constructor(
    private readonly minIntervalMs: number,
    private readonly now: () => number = Date.now,
    private readonly sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
  ) {}

  /** Vrai si l'hôte est en pause (bloqué ou limité) */
  isPaused(): boolean {
    return this.now() < this.pausedUntil;
  }

  pause(ms: number) {
    this.pausedUntil = Math.max(this.pausedUntil, this.now() + ms);
  }

  /** Attend le prochain créneau disponible. */
  acquire(): Promise<void> {
    const run = async () => {
      const t = this.now();
      const wait = Math.max(0, this.nextSlot - t);
      this.nextSlot = Math.max(t, this.nextSlot) + this.minIntervalMs;
      if (wait > 0) await this.sleep(wait);
    };
    this.chain = this.chain.then(run, run);
    return this.chain;
  }
}
