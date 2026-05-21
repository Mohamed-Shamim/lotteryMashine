import { EventBus, EVENTS } from "../events/EventBus.js";
import { NETWORK_COMMANDS } from "./NetworkEvents.js";

export class SyncManager {
  /**
   * @param {SocketManager} socketManager 
   * @param {AppStateMachine} appStateMachine 
   */
  constructor(socketManager, appStateMachine) {
    this.socket = socketManager;
    this.fsm = appStateMachine;
    
    this.boundOnMix = null;
    this.boundOnDraw = null;
    this.boundOnReset = null;
    this.boundOnSync = null;
    
    this.init();
  }

  init() {
    this.boundOnMix = (data) => {
      console.log("[SyncManager] Received remote MIX_MACHINE command.");
      // Trigger local mix
      EventBus.emit(EVENTS.MIX_MACHINE, data);
    };

    this.boundOnDraw = (data) => {
      console.log(`[SyncManager] Received remote DRAW_START command for ball ${data.num}`);
      // Trigger local draw
      EventBus.emit(EVENTS.DRAW_START, data);
    };

    this.boundOnReset = (data) => {
      console.log("[SyncManager] Received remote RESET_MACHINE command.");
      // Trigger local reset
      EventBus.emit(EVENTS.RESET_MACHINE, data);
    };

    this.boundOnSync = (data) => {
      if (this.fsm && data.state) {
        console.log(`[SyncManager] Syncing state to: ${data.state}`);
        this.fsm.transition(data.state, data.payload);
      }
    };

    this.socket.on(NETWORK_COMMANDS.TRIGGER_MIX, this.boundOnMix);
    this.socket.on(NETWORK_COMMANDS.TRIGGER_DRAW, this.boundOnDraw);
    this.socket.on(NETWORK_COMMANDS.TRIGGER_RESET, this.boundOnReset);
    this.socket.on(NETWORK_COMMANDS.STATE_SYNC, this.boundOnSync);
  }

  /**
   * Replicates local state machine changes to peer sockets.
   * @param {string} stateName 
   * @param {any} [payload] 
   */
  sendStateUpdate(stateName, payload = null) {
    this.socket.send(NETWORK_COMMANDS.STATE_SYNC, {
      state: stateName,
      payload,
    });
  }

  dispose() {
    if (this.socket) {
      this.socket.off(NETWORK_COMMANDS.TRIGGER_MIX, this.boundOnMix);
      this.socket.off(NETWORK_COMMANDS.TRIGGER_DRAW, this.boundOnDraw);
      this.socket.off(NETWORK_COMMANDS.TRIGGER_RESET, this.boundOnReset);
      this.socket.off(NETWORK_COMMANDS.STATE_SYNC, this.boundOnSync);
    }
  }
}
