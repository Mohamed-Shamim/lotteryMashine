export const DRAW_GROUPS = [
  {
    id: "pick-3",
    name: "PICK 3",
    groupLabel: "GROUP 1",
    offsetX: -5.5,
    machines: [
      {
        id: "m1",
        label: "HUNDREDS",
        ballColor: "#e05c61",
        labelColor: "#d6484e",
      },
      {
        id: "m2",
        label: "TENS",
        ballColor: "#ffffff",
        labelColor: "#7a8194",
      },
      {
        id: "m3",
        label: "UNITS",
        ballColor: "#5c9ce0",
        labelColor: "#4483d3",
      },
    ],
  },
  {
    id: "pick-4",
    name: "PICK 4",
    groupLabel: "GROUP 2",
    offsetX: 4.4,
    machines: [
      {
        id: "m4",
        label: "THOUSANDS",
        ballColor: "#e0a35c",
        labelColor: "#e09128",
      },
      {
        id: "m5",
        label: "HUNDREDS",
        ballColor: "#e079ab",
        labelColor: "#d16a9a",
      },
      {
        id: "m6",
        label: "TENS",
        ballColor: "#aa90f6",
        labelColor: "#957cdb",
      },
      {
        id: "m7",
        label: "UNITS",
        ballColor: "#68c86c",
        labelColor: "#56b35a",
      },
    ],
  },
];

export const TIMING_CONFIG = {
  mixDurationMs: 3000,
  drawDelayPerMachineMs: 800,
  resetDurationMs: 1200,
};
