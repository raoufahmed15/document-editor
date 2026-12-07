export class SaveQueue<Payload extends Record<string, unknown>> {
  private pending: Payload | null = null;
  private inFlight: Promise<void> | null = null;

  constructor(private readonly persist: (payload: Payload) => Promise<void>) {}

  enqueue(payload: Payload) {
    this.pending = Object.assign({}, this.pending, payload);
    return this.process();
  }

  flush() {
    return this.process();
  }

  private process(): Promise<void> {
    if (this.inFlight) return this.inFlight;

    const operation = (async () => {
      while (this.pending) {
        const current = this.pending;
        this.pending = null;
        try {
          await this.persist(current);
        } catch (error) {
          const newer = this.pending;
          if (newer) {
            this.pending = Object.assign({}, current, newer);
            continue;
          }
          this.pending = current;
          throw error;
        }
      }
    })();

    this.inFlight = operation;
    void operation.then(
      () => {
        if (this.inFlight === operation) this.inFlight = null;
      },
      () => {
        if (this.inFlight === operation) this.inFlight = null;
      },
    );
    return operation;
  }
}
