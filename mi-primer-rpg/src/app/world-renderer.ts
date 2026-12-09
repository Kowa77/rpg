import { VillageWorld, WORLD_HEIGHT, WORLD_WIDTH } from './world';

function rounded(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function renderVillage(
  ctx: CanvasRenderingContext2D,
  world: VillageWorld,
  time: number,
): void {
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = '#90a967';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.fillStyle = '#6f9a63';
  for (let x = 0; x < WORLD_WIDTH; x += 46) {
    for (let y = 260; y < WORLD_HEIGHT; y += 38) {
      if ((x + y) % 4 === 0) ctx.fillRect(x + 10, y + 8, 3, 12);
    }
  }

  ctx.fillStyle = '#b79a68';
  ctx.fillRect(0, 270, WORLD_WIDTH, 20);
  ctx.fillRect(290, 245, 32, 555);
  ctx.fillRect(920, 245, 32, 555);

  ctx.fillStyle = '#78af9d';
  ctx.fillRect(520, 610, 260, 190);
  ctx.fillStyle = '#91c3b4';
  ctx.fillRect(520, 610, 260, 5);
  ctx.fillStyle = 'rgba(223,236,198,.45)';
  for (let y = 635; y < 790; y += 24) ctx.fillRect(530 + Math.sin(time / 500 + y) * 20, y, 220, 3);

  ctx.fillStyle = '#8b6748';
  ctx.fillRect(270, 620, 640, 72);
  ctx.fillStyle = '#b08b62';
  ctx.fillRect(270, 612, 640, 14);
  ctx.fillStyle = '#684934';
  for (let x = 290; x < 900; x += 60) ctx.fillRect(x, 620, 8, 72);
  ctx.fillStyle = '#5e4835';
  ctx.fillRect(300, 592, 16, 112);
  ctx.fillRect(884, 592, 16, 112);

  ctx.fillStyle = '#cbb887';
  ctx.beginPath();
  ctx.arc(650, 430, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a89566';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(650, 430, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9e8f62';
  ctx.beginPath();
  ctx.arc(650, 430, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c4ad77';
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    ctx.fillRect(650 + Math.cos(angle) * 82 - 7, 430 + Math.sin(angle) * 82 - 7, 14, 14);
  }

  drawBuilding(ctx, world.buildings[0], '#d7b989', '#9e7d5a', '#7b573e');
  drawBuilding(ctx, world.buildings[1], '#d4b39b', '#9b6f58', '#4d3d37');
  drawBuilding(ctx, world.buildings[2], '#b8bdb1', '#81978c', '#53655e');
  drawBuilding(ctx, world.buildings[3], '#d9bb88', '#af8a58', '#6a563d');
  drawChurch(ctx);
  drawStation(ctx);

  ctx.fillStyle = '#5a844f';
  for (const [x, y] of [
    [355, 330],
    [390, 348],
    [835, 330],
    [870, 350],
    [770, 535],
    [520, 530],
  ]) {
    ctx.fillRect(x - 16, y - 20, 32, 32);
    ctx.fillStyle = '#477845';
    ctx.beginPath();
    ctx.arc(x, y - 24, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a844f';
  }

  for (const plant of world.plants) {
    const shake = plant.hits ? Math.sin(time / 60) * 2 : 0;
    ctx.fillStyle = '#4f7a43';
    ctx.fillRect(plant.x - 2 + shake, plant.y - 5, 4, 20);
    ctx.beginPath();
    ctx.ellipse(plant.x - 8 + shake, plant.y - 2, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(plant.x + 8 + shake, plant.y - 2, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const coin of world.coins) {
    ctx.fillStyle = '#e2bd63';
    ctx.beginPath();
    ctx.ellipse(coin.x, coin.y, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff2a8';
    ctx.fillRect(coin.x - 2, coin.y - 6, 3, 10);
  }

  if (world.bridgeSecretOpen) {
    ctx.fillStyle = '#242e2c';
    ctx.fillRect(624, 610, 52, 78);
    ctx.fillStyle = '#718c72';
    ctx.fillRect(630, 616, 40, 72);
    ctx.fillStyle = '#d2bb71';
    ctx.beginPath();
    ctx.arc(658, 650, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#5f5540';
    ctx.fillRect(624, 610, 52, 78);
  }

  drawPlayer(ctx, world);
  drawMinimap(ctx, world);
}

function drawBuilding(
  ctx: CanvasRenderingContext2D,
  building: VillageWorld['buildings'][number],
  wall: string,
  roof: string,
  trim: string,
): void {
  ctx.fillStyle = trim;
  ctx.fillRect(building.x - 12, building.y + building.h - 14, building.w + 24, 14);
  ctx.fillStyle = wall;
  ctx.fillRect(building.x, building.y + 34, building.w, building.h - 34);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(building.x - 18, building.y + 45);
  ctx.lineTo(building.x + building.w / 2, building.y);
  ctx.lineTo(building.x + building.w + 18, building.y + 45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(building.x + building.w / 2 - 23, building.y + building.h - 58, 46, 58);
  ctx.fillStyle = '#d8c9a4';
  ctx.fillRect(building.x + 25, building.y + 78, 38, 34);
  ctx.fillRect(building.x + building.w - 63, building.y + 78, 38, 34);
  ctx.fillStyle = '#6d7e76';
  ctx.fillRect(building.x + 31, building.y + 84, 26, 22);
  ctx.fillRect(building.x + building.w - 57, building.y + 84, 26, 22);
  ctx.fillStyle = '#f1e5c2';
  ctx.font = 'bold 13px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText(building.name, building.x + building.w / 2, building.y + 64);
  ctx.textAlign = 'start';
}

function drawChurch(ctx: CanvasRenderingContext2D): void {
  const b = { x: 985, y: 322, w: 220, h: 180 };
  ctx.fillStyle = '#6e7568';
  ctx.fillRect(b.x - 12, b.y + b.h - 12, b.w + 24, 12);
  ctx.fillStyle = '#ded0a8';
  ctx.fillRect(b.x, b.y + 50, b.w, b.h - 50);
  ctx.fillStyle = '#6f6958';
  ctx.beginPath();
  ctx.moveTo(b.x - 15, b.y + 55);
  ctx.lineTo(b.x + b.w / 2, b.y + 8);
  ctx.lineTo(b.x + b.w + 15, b.y + 55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b3a27b';
  ctx.fillRect(b.x + 78, b.y - 42, 64, 56);
  ctx.fillStyle = '#6f6958';
  ctx.beginPath();
  ctx.moveTo(b.x + 70, b.y - 40);
  ctx.lineTo(b.x + 110, b.y - 88);
  ctx.lineTo(b.x + 150, b.y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d665e';
  ctx.fillRect(b.x + 96, b.y + 92, 28, 88);
  ctx.fillStyle = '#e7dba8';
  ctx.font = 'bold 14px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText('IGLESIA', b.x + 110, b.y + 70);
  ctx.textAlign = 'start';
}

function drawStation(ctx: CanvasRenderingContext2D): void {
  const b = { x: 55, y: 336, w: 210, h: 155 };
  ctx.fillStyle = '#6b6b5d';
  ctx.fillRect(b.x - 12, b.y + b.h - 12, b.w + 24, 12);
  ctx.fillStyle = '#b2b8aa';
  ctx.fillRect(b.x, b.y + 40, b.w, b.h - 40);
  ctx.fillStyle = '#59695f';
  ctx.beginPath();
  ctx.moveTo(b.x - 15, b.y + 48);
  ctx.lineTo(b.x + b.w / 2, b.y);
  ctx.lineTo(b.x + b.w + 15, b.y + 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4b5550';
  ctx.fillRect(b.x + 85, b.y + 102, 40, 53);
  ctx.fillStyle = '#edf0d9';
  ctx.font = 'bold 13px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText('JEFATURA', b.x + 105, b.y + 72);
  ctx.textAlign = 'start';
}

function drawPlayer(ctx: CanvasRenderingContext2D, world: VillageWorld): void {
  const x = world.player.x,
    y = world.player.y;
  ctx.fillStyle = 'rgba(49,66,54,.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 15, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a5962';
  ctx.fillRect(x - 10, y + 2, 7, 20);
  ctx.fillRect(x + 3, y + 2, 7, 20);
  ctx.fillStyle = '#b6d0cb';
  ctx.fillRect(x - 13, y - 9, 26, 21);
  ctx.fillStyle = '#d8aa79';
  ctx.fillRect(x - 8, y - 21, 16, 15);
  ctx.fillStyle = '#5a4436';
  ctx.fillRect(x - 9, y - 25, 18, 7);
  ctx.fillStyle = '#263f45';
  ctx.fillRect(x - 9, y - 10, 18, 4);
}

function drawMinimap(ctx: CanvasRenderingContext2D, world: VillageWorld): void {
  ctx.fillStyle = 'rgba(29,44,39,.88)';
  ctx.beginPath();
  ctx.roundRect(1035, 720, 220, 58, 8);
  ctx.fill();
  ctx.strokeStyle = '#87978a';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#cbd5b9';
  ctx.font = '11px Georgia';
  ctx.fillText('PUEBLO NUEVO', 1055, 742);
  ctx.fillStyle = '#d5b66e';
  ctx.beginPath();
  ctx.arc(1055 + (world.player.x / WORLD_WIDTH) * 170, 759, 4, 0, Math.PI * 2);
  ctx.fill();
}
