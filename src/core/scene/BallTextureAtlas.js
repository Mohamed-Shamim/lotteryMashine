import * as THREE from "three";

const DIGITS = Array.from({ length: 10 }, (_, index) => index);
const CELL_WIDTH = 512;
const CELL_HEIGHT = 256;
const CELL_INSET = 1;

export class BallTextureAtlas {
  constructor(renderer, colors, resourceTracker) {
    this.renderer = renderer;
    this.resourceTracker = resourceTracker;
    this.colors = [...new Set(colors.map((color) => this.normalizeColor(color)))];
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d");

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.resourceTracker?.track(this.texture);

    this.rebuild();
  }

  getCell(number, colorHex) {
    const digit = this.normalizeDigit(number);
    const color = this.normalizeColor(colorHex);
    this.ensureColor(color);

    const column = DIGITS.indexOf(digit);
    const row = this.colors.indexOf(color);
    const width = this.canvas.width;
    const height = this.canvas.height;

    return {
      texture: this.texture,
      rect: new THREE.Vector4(
        (column * CELL_WIDTH + CELL_INSET) / width,
        1 - ((row + 1) * CELL_HEIGHT - CELL_INSET) / height,
        (CELL_WIDTH - CELL_INSET * 2) / width,
        (CELL_HEIGHT - CELL_INSET * 2) / height
      ),
    };
  }

  ensureColor(color) {
    if (this.colors.includes(color)) return;
    this.colors.push(color);
    this.rebuild();
  }

  rebuild() {
    this.canvas.width = DIGITS.length * CELL_WIDTH;
    this.canvas.height = Math.max(this.colors.length, 1) * CELL_HEIGHT;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.colors.forEach((color, row) => {
      DIGITS.forEach((digit, column) => {
        this.drawCell(column * CELL_WIDTH, row * CELL_HEIGHT, digit, color);
      });
    });

    this.texture.image = this.canvas;
    this.texture.needsUpdate = true;
  }

  drawCell(x, y, digit, color) {
    const ctx = this.ctx;

    ctx.fillStyle = color;
    ctx.fillRect(x, y, CELL_WIDTH, CELL_HEIGHT);

    const gradient = ctx.createLinearGradient(0, y, 0, y + CELL_HEIGHT);
    gradient.addColorStop(0, "rgba(255,255,255,0.15)");
    gradient.addColorStop(1, "rgba(0,0,0,0.15)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, CELL_WIDTH, CELL_HEIGHT);

    const badgeRadius = 72;
    const badgeCenters = [64, 192, 320, 448];

    badgeCenters.forEach((centerX) => {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x + centerX, y + CELL_HEIGHT / 2, badgeRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(0, 0, 0, 0.08)";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    ctx.fillStyle = "#111111";
    ctx.font = 'bold 100px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    badgeCenters.forEach((centerX) => {
      ctx.fillText(digit.toString(), x + centerX, y + CELL_HEIGHT / 2);
    });
  }

  normalizeDigit(number) {
    const numeric = Number(number);
    if (!Number.isFinite(numeric)) return 0;
    return THREE.MathUtils.clamp(Math.trunc(numeric), 0, 9);
  }

  normalizeColor(colorHex) {
    return `#${new THREE.Color(colorHex).getHexString()}`;
  }

  dispose() {
    this.texture.dispose();
  }
}
