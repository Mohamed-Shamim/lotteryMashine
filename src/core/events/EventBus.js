import { EVENTS } from "./EventTypes.js";

class CustomEventBus {
  constructor() {
    this.listeners = new Map();
    this.wrappers = new Map(); // Maps original handler to its wrapped version for EventTarget compatibility
  }

  /**
   * Subscribe to an event.
   * @param {string} type 
   * @param {Function} callback 
   */
  subscribe(type, callback) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type).add(callback);
  }

  /**
   * Unsubscribe from an event.
   * @param {string} type 
   * @param {Function} callback 
   */
  unsubscribe(type, callback) {
    if (this.listeners.has(type)) {
      this.listeners.get(type).delete(callback);
    }
  }

  /**
   * Emit an event to all subscribers.
   * @param {string} type 
   * @param {any} data 
   */
  emit(type, data) {
    if (this.listeners.has(type)) {
      this.listeners.get(type).forEach((callback) => {
        try {
          callback(data);
        } catch (err) {
          console.error(`[EventBus] Error in listener for event "${type}":`, err);
        }
      });
    }
  }

  /**
   * Subscribe to an event once.
   * @param {string} type 
   * @param {Function} callback 
   */
  once(type, callback) {
    const onceWrapper = (data) => {
      this.unsubscribe(type, onceWrapper);
      callback(data);
    };
    this.subscribe(type, onceWrapper);
  }

  // --- Backward Compatibility for Native EventTarget Methods ---

  addEventListener(type, handler) {
    const wrappedHandler = (data) => {
      handler({ detail: data, type });
    };
    if (!this.wrappers.has(handler)) {
      this.wrappers.set(handler, []);
    }
    this.wrappers.get(handler).push({ type, wrapped: wrappedHandler });
    this.subscribe(type, wrappedHandler);
  }

  removeEventListener(type, handler) {
    if (this.wrappers.has(handler)) {
      const list = this.wrappers.get(handler);
      const index = list.findIndex((item) => item.type === type);
      if (index !== -1) {
        const { wrapped } = list.splice(index, 1)[0];
        this.unsubscribe(type, wrapped);
      }
    }
  }

  dispatchEvent(event) {
    const type = event.type;
    const detail = event.detail;
    this.emit(type, detail);
  }
}

export const EventBus = new CustomEventBus();
export { EVENTS };
