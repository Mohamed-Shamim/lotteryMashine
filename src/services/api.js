export const apiService = {
  async fetchLatestDrawResults() {
    const res = await fetch("/api/v1/draw/latest");
    return res.json();
  },
};
