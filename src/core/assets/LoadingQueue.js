/**
 * Prioritized loading queue scheduler.
 */
export class LoadingQueue {
  constructor() {
    this.queue = [];
    this.totalCount = 0;
    this.completedCount = 0;
    this.isProcessing = false;
    this.onProgress = null;
    this.onComplete = null;
  }

  /**
   * Registers a loading task.
   * @param {Function} loadFunction async loading promise
   * @param {number} [priority] high priorities are loaded first
   */
  addTask(loadFunction, priority = 0) {
    this.queue.push({
      fn: loadFunction,
      priority,
      done: false,
    });
    this.totalCount++;
    // Sort descending by priority
    this.queue.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Executes queued loads sequentially.
   */
  async process() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    for (let task of this.queue) {
      if (task.done) continue;
      try {
        await task.fn();
      } catch (err) {
        console.error("[LoadingQueue] Task execution failed:", err);
      }
      task.done = true;
      this.completedCount++;

      if (this.onProgress) {
        this.onProgress(this.completedCount / this.totalCount);
      }
    }

    this.isProcessing = false;
    if (this.onComplete) {
      this.onComplete();
    }
  }

  reset() {
    this.queue = [];
    this.totalCount = 0;
    this.completedCount = 0;
    this.isProcessing = false;
  }
}
