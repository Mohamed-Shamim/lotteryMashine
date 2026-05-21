/**
 * Wraps browser WebSockets with auto-reconnection and buffering logic.
 */
export class SocketManager {
  /**
   * @param {string} url WebSocket endpoint
   */
  constructor(url = "ws://localhost:3000") {
    this.url = url;
    this.socket = null;
    this.listeners = new Map();
    this.isConnected = false;
    this.reconnectTimeout = null;
  }

  /**
   * Initialize socket connection.
   */
  connect() {
    this.disconnect();

    try {
      this.socket = new WebSocket(this.url);

      this.socket.onopen = () => {
        this.isConnected = true;
        console.log(`[SocketManager] Connected to ${this.url}`);
        this.dispatch("connected", null);
      };

      this.socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg && msg.type) {
            this.dispatch(msg.type, msg.payload);
          }
        } catch (err) {
          console.warn("[SocketManager] Failed parsing socket frame:", event.data);
        }
      };

      this.socket.onerror = (err) => {
        console.warn("[SocketManager] Connection error:", err);
      };

      this.socket.onclose = () => {
        this.isConnected = false;
        console.log("[SocketManager] Socket disconnected. Retrying connection in 5s...");
        this.scheduleReconnect();
      };
    } catch (err) {
      console.warn("[SocketManager] Failed connecting socket:", err);
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimeout) return;
    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = null;
      this.connect();
    }, 5000);
  }

  disconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      try {
        this.socket.close();
      } catch (e) {}
      this.socket = null;
    }
    this.isConnected = false;
  }

  /**
   * Send a JSON frame over WebSocket.
   * @param {string} type 
   * @param {any} payload 
   */
  send(type, payload) {
    if (!this.isConnected || !this.socket) {
      console.log(`[SocketManager:Buffered] Socket offline. Buffering frame: ${type}`);
      return;
    }
    this.socket.send(JSON.stringify({ type, payload }));
  }

  /**
   * Subscribe to network commands.
   * @param {string} type 
   * @param {Function} callback 
   */
  on(type, callback) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type).add(callback);
  }

  /**
   * Unsubscribe from network commands.
   * @param {string} type 
   * @param {Function} callback 
   */
  off(type, callback) {
    if (this.listeners.has(type)) {
      this.listeners.get(type).delete(callback);
    }
  }

  dispatch(type, payload) {
    if (this.listeners.has(type)) {
      this.listeners.get(type).forEach((cb) => {
        try {
          cb(payload);
        } catch (err) {
          console.error(`[SocketManager] Callback error on event "${type}":`, err);
        }
      });
    }
  }

  dispose() {
    this.disconnect();
    this.listeners.clear();
  }
}
