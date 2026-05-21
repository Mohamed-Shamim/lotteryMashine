export class DrawScheduler {
  constructor(nextDrawTime, onTick, onTrigger) {
    this.nextDrawTime = new Date(nextDrawTime).getTime();
    this.onTick = onTick;
    this.onTrigger = onTrigger;
    this.timerId = null;
  }

  start() {
    this.stop();
    this.timerId = setInterval(() => {
      const now = Date.now();
      const diff = this.nextDrawTime - now;

      if (diff <= 0) {
        this.stop();
        this.onTrigger();
      } else {
        this.onTick(diff);
      }
    }, 1000);
  }

  stop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
