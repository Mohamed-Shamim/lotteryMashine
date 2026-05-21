export class LiveSocketConnection {
  constructor(url, onDrawReceived) {
    this.url = url;
    this.onDrawReceived = onDrawReceived;
    this.ws = null;
  }

  connect() {
    this.ws = new WebSocket(this.url);
    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "TRIGGER_DRAW") {
        this.onDrawReceived(data.payload);
      }
    };
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }
}
