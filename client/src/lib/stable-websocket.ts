// Simplified stable WebSocket implementation
class StableWebSocket {
  private ws: WebSocket | null = null;
  private url: string;
  private messageHandlers: ((data: any) => void)[] = [];
  private closeHandlers: (() => void)[] = [];
  private reconnectTimeout?: NodeJS.Timeout;
  public reconnectAttempts = 0;
  private isIntentionallyClosed = false;

  constructor(url: string) {
    this.url = url;
    this.connect();
  }

  private connect() {
    if (this.isIntentionallyClosed) return;
    
    try {
      this.ws = new WebSocket(this.url);
      this.setupEventListeners();
    } catch (error) {
      console.error('WebSocket connection error:', error);
      this.scheduleReconnect();
    }
  }

  private setupEventListeners() {
    if (!this.ws) return;

    this.ws.addEventListener('open', () => {
      console.log('WebSocket connection established');
      this.reconnectAttempts = 0;
    });

    this.ws.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Handle pong silently
        if (data.type === 'pong') {
          return;
        }
        
        // Notify all message handlers
        this.messageHandlers.forEach(handler => handler(data));
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    });

    this.ws.addEventListener('close', () => {
      console.log('WebSocket connection closed');
      this.ws = null;
      
      // Notify close handlers
      this.closeHandlers.forEach(handler => handler());
      
      if (!this.isIntentionallyClosed) {
        this.scheduleReconnect();
      }
    });

    this.ws.addEventListener('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  private scheduleReconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    
    // Use a fixed 10 second delay for stability
    const delay = 10000;
    console.log(`Attempting reconnect in ${delay}ms`);
    
    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = undefined;
      this.reconnectAttempts++;
      this.connect();
    }, delay);
  }

  public send(data: any) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.warn('WebSocket not connected, cannot send message');
      return;
    }
    
    try {
      this.ws.send(JSON.stringify(data));
    } catch (error) {
      console.error('Error sending WebSocket message:', error);
    }
  }

  public onMessage(handler: (data: any) => void) {
    this.messageHandlers.push(handler);
  }

  public onClose(handler: () => void) {
    this.closeHandlers.push(handler);
  }

  public close() {
    this.isIntentionallyClosed = true;
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = undefined;
    }
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  public get readyState(): number {
    return this.ws?.readyState || WebSocket.CLOSED;
  }
}

export default StableWebSocket;