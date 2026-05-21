/**
 * Serializes and imports replay session logs, handling JSON serialization and export.
 */
export class ReplaySerializer {
  /**
   * Packs session logs.
   * @param {object} session 
   * @returns {string}
   */
  static serialize(session) {
    return JSON.stringify(session);
  }

  /**
   * Unpacks and validates session logs.
   * @param {string} jsonString 
   * @returns {object|null}
   */
  static deserialize(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (!data || typeof data.seed !== "number" || !Array.isArray(data.frames)) {
        throw new Error("Malformed session log data.");
      }
      return data;
    } catch (err) {
      console.error("[ReplaySerializer] Deserialization failed:", err);
      return null;
    }
  }

  /**
   * Triggers a browser file download of the replay.
   * @param {object} session 
   */
  static download(session) {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(session));
    const elem = document.createElement("a");
    elem.setAttribute("href", dataStr);
    elem.setAttribute("download", `draw-replay-${session.timestamp}.json`);
    document.body.appendChild(elem);
    elem.click();
    document.body.removeChild(elem);
  }
}
