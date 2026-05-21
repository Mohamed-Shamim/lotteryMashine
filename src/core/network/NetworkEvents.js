/**
 * Network replication and sync message types.
 */
export const NETWORK_COMMANDS = {
  CONNECT: "CONNECT",
  DISCONNECT: "DISCONNECT",
  JOIN_ROOM: "JOIN_ROOM",
  LEAVE_ROOM: "LEAVE_ROOM",

  // Remote controls
  TRIGGER_MIX: "TRIGGER_MIX",
  TRIGGER_DRAW: "TRIGGER_DRAW",
  TRIGGER_RESET: "TRIGGER_RESET",

  // State replication
  STATE_SYNC: "STATE_SYNC",
};
