import { Part, BOT_PART_PROPERTIES } from '../types';

const partSize = 100;

function drawCPU(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#2ecc71';
  ctx.fillRect(20, 20, 60, 60);
  ctx.strokeStyle = '#27ae60';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 60, 60);
  ctx.fillStyle = '#f1c40f';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(25 + i * 13, 15, 5, 5); ctx.fillRect(25 + i * 13, 80, 5, 5);
    ctx.fillRect(15, 25 + i * 13, 5, 5); ctx.fillRect(80, 25 + i * 13, 5, 5);
  }
  ctx.fillStyle = '#34495e';
  ctx.fillRect(35, 35, 30, 30);
}

function drawEngine(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#7f8c8d';
  ctx.beginPath(); ctx.moveTo(20, 30); ctx.lineTo(80, 30); ctx.lineTo(80, 70); ctx.lineTo(20, 70); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#95a5a6';
  ctx.fillRect(25, 20, 10, 10); ctx.fillRect(45, 20, 10, 10); ctx.fillRect(65, 20, 10, 10);
  ctx.fillStyle = '#333'; ctx.fillRect(80, 45, 10, 10);
}

function drawPowerBlock(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#f1c40f';
  ctx.beginPath(); ctx.moveTo(50, 20); ctx.lineTo(30, 55); ctx.lineTo(50, 55); ctx.lineTo(50, 85); ctx.lineTo(70, 45); ctx.lineTo(50, 45); ctx.closePath();
  ctx.fill(); ctx.strokeStyle = '#d35400'; ctx.stroke();
  // ctx.shadowBlur = 10; ctx.shadowColor = 'yellow'; ctx.stroke(); ctx.shadowBlur = 0; // Shadow can be performance heavy, keeping it same as original
}

function drawMachineGun(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#2c3e50'; ctx.fillRect(20, 40, 60, 20); ctx.fillRect(70, 35, 15, 30);
  ctx.fillStyle = '#34495e'; ctx.fillRect(30, 60, 10, 15);
  ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.moveTo(30, 47); ctx.lineTo(70, 47); ctx.moveTo(30, 53); ctx.lineTo(70, 53); ctx.stroke();
}

function drawMissileLauncher(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#c0392b'; ctx.fillRect(20, 30, 50, 40);
  ctx.fillStyle = '#e74c3c'; ctx.fillRect(70, 32, 10, 8); ctx.fillRect(70, 42, 10, 8); ctx.fillRect(70, 52, 10, 8); ctx.fillRect(70, 62, 10, 8);
  ctx.fillStyle = '#2c3e50'; ctx.fillRect(15, 65, 10, 15);
}

function drawSteelArmor(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#bdc3c7'; ctx.fillRect(15, 15, 70, 70);
  ctx.strokeStyle = '#7f8c8d'; ctx.lineWidth = 4; ctx.strokeRect(20, 20, 60, 60);
}

function drawActiveSteelArmor(ctx: CanvasRenderingContext2D) {
  drawSteelArmor(ctx);
  ctx.fillStyle = '#7f8c8d'; ctx.beginPath(); ctx.arc(25, 25, 3, 0, Math.PI * 2); ctx.arc(75, 25, 3, 0, Math.PI * 2); ctx.arc(25, 75, 3, 0, Math.PI * 2); ctx.arc(75, 75, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3498db'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(30, 30); ctx.lineTo(70, 70); ctx.moveTo(70, 30); ctx.lineTo(30, 70); ctx.stroke();
}

function drawNailGun(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#d35400'; ctx.fillRect(20, 45, 50, 20);
  ctx.fillStyle = '#e67e22'; ctx.fillRect(15, 45, 10, 35);
  ctx.fillStyle = '#7f8c8d'; ctx.fillRect(70, 50, 20, 10);
  ctx.strokeStyle = '#95a5a6'; ctx.beginPath(); ctx.moveTo(85, 55); ctx.lineTo(95, 55); ctx.stroke();
}

function drawFlakCannon(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#2c3e50'; ctx.fillRect(20, 35, 50, 30); ctx.fillRect(25, 65, 12, 15);
  ctx.fillStyle = '#7f8c8d'; ctx.fillRect(65, 30, 18, 40); ctx.fillRect(28, 42, 16, 5); ctx.fillRect(28, 53, 16, 5);
  ctx.fillStyle = '#d35400'; ctx.fillRect(50, 35, 7, 30); ctx.fillRect(43, 65, 18, 8);
  ctx.fillStyle = '#34495e'; ctx.fillRect(83, 40, 8, 20);
}

function drawEnergyShield(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#2233ff';
  ctx.beginPath();
  ctx.moveTo(50, 20); ctx.lineTo(76, 31); ctx.lineTo(71, 59); ctx.lineTo(50, 80); ctx.lineTo(29, 59); ctx.lineTo(24, 31);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3498db'; ctx.lineWidth = 3; ctx.stroke();

  ctx.fillStyle = '#85c1e9';
  ctx.fillRect(46, 34, 8, 26);
  ctx.fillRect(37, 44, 26, 8);
}

function drawShieldOverlay(ctx: CanvasRenderingContext2D, part: Part) {
  const shieldPointsMax = part[BOT_PART_PROPERTIES.shieldPointsMax];
  const shieldPointsLeft = part[BOT_PART_PROPERTIES.shieldPointsLeft];
  if (shieldPointsMax === undefined || shieldPointsLeft === undefined) return;

  const shieldRatio = shieldPointsMax > 0
    ? Math.max(0, Math.min(1, shieldPointsLeft / shieldPointsMax))
    : 0;
  const shieldOpacity = 0.04 + shieldRatio * 0.36;

  ctx.fillStyle = `rgba(255, 255, 255, ${shieldOpacity})`;
  ctx.strokeStyle = `rgba(255, 255, 255, ${shieldOpacity})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(partSize / 2, partSize / 2, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawEmpMissile(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#287c83';
  ctx.beginPath();
  ctx.moveTo(29, 42); ctx.lineTo(17, 28); ctx.lineTo(44, 42);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(29, 58); ctx.lineTo(17, 72); ctx.lineTo(44, 58);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#34495e';
  ctx.beginPath();
  ctx.moveTo(18, 42); ctx.lineTo(59, 42); ctx.lineTo(79, 50); ctx.lineTo(59, 58); ctx.lineTo(18, 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#95a5a6';
  ctx.beginPath();
  ctx.moveTo(59, 42); ctx.lineTo(79, 50); ctx.lineTo(59, 58);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1abc9c';
  ctx.fillRect(25, 43, 4, 14);
  ctx.fillStyle = '#85c1e9';
  ctx.beginPath();
  ctx.moveTo(51, 43); ctx.lineTo(43, 51); ctx.lineTo(48, 51); ctx.lineTo(47, 57); ctx.lineTo(57, 47); ctx.lineTo(50, 48);
  ctx.closePath();
  ctx.fill();
}

const drawFunctions: Record<string, (ctx: CanvasRenderingContext2D) => void> = {
  'cpu_v1': drawCPU,
  'engine_v1': drawEngine,
  'power_v1': drawPowerBlock,
  'machine-gun_v1': drawMachineGun,
  'missile-launcher_v1': drawMissileLauncher,
  'steel-armor_v1': drawSteelArmor,
  'active-steel-armor_v1': drawActiveSteelArmor,
  'nailgun_v1': drawNailGun,
  'flak-cannon_v1': drawFlakCannon,
  'energy-shield_v1': drawEnergyShield,
  'emp-missile_v1': drawEmpMissile,
};

export function drawPartOnCanvas(canvas: HTMLCanvasElement, part: Part) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const partDrawingFunction = part[BOT_PART_PROPERTIES.partDrawingFunction];
  const drawFunc = drawFunctions[partDrawingFunction];

  canvas.width = partSize;
  canvas.height = partSize;

  if (drawFunc) {
    ctx.save();
    // Background square
    ctx.fillStyle = '#333';
    ctx.fillRect(0, 0, partSize, partSize);
    ctx.strokeStyle = '#555';
    ctx.strokeRect(0, 0, partSize, partSize);

    drawFunc(ctx);

    if (part[BOT_PART_PROPERTIES.hitPointsMax] !== undefined && part[BOT_PART_PROPERTIES.hitPointsLeft] !== undefined) {
      // Draw red cross if hit points are 0 or less
      if (part[BOT_PART_PROPERTIES.hitPointsLeft] <= 0) {
        ctx.strokeStyle = 'rgba(255, 0, 0, 1)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(10, 10);
        ctx.lineTo(90, 90);
        ctx.moveTo(90, 10);
        ctx.lineTo(10, 90);
        ctx.stroke();
      }
      // Draw red tint if hit points are less than max
      else if (part[BOT_PART_PROPERTIES.hitPointsLeft] < part[BOT_PART_PROPERTIES.hitPointsMax]) {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
        ctx.fillRect(0, 0, partSize, partSize);
      }
    }

    drawShieldOverlay(ctx, part);

    ctx.restore();
  }
}

export function drawShieldOverlayOnCanvas(canvas: HTMLCanvasElement, part: Part) {
  canvas.width = partSize;
  canvas.height = partSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  drawShieldOverlay(ctx, part);
  ctx.restore();
}
