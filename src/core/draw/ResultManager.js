export class ResultManager {
  constructor(apiService = null) {
    this.apiService = apiService;
  }

  async generateResults(groupsConfig) {
    if (this.apiService) {
      try {
        return await this.apiService.fetchLatestDrawResults();
      } catch (e) {
        console.error(
          "Failed to fetch official results, falling back to local simulation:",
          e
        );
      }
    }

    const results = {};
    groupsConfig.forEach((group) => {
      results[group.id] = Array.from(
        { length: group.machines.length },
        () => Math.floor(Math.random() * 10)
      );
    });
    return results;
  }
}
