import { VillageWorld, WORLD_HEIGHT, WORLD_WIDTH } from './world';

const villageImage = new Image();
villageImage.src = '/assets/town-world/preview/pueblo_nuevo_2x.png?v=20251210';

const characterImage = new Image();
characterImage.src = '/assets/characters/player_blue.png';

export function renderVillage(
  ctx: CanvasRenderingContext2D,
  world: VillageWorld,
  time: number,
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#395744';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  if (villageImage.complete) {
    ctx.drawImage(villageImage, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  drawCoins(ctx, world, time);
  drawPlayer(ctx, world, time);
  drawMinimap(ctx, world);
}

function drawPlayer(ctx: CanvasRenderingContext2D, world: VillageWorld, time: number): void {
  const x = world.player.x;
  const y = world.player.y;
  ctx.fillStyle = 'rgba(19, 35, 28, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (characterImage.complete) {
    ctx.drawImage(characterImage, Math.round(x - 24), Math.round(y - 48), 48, 48);
  } else {
    ctx.fillStyle = '#d8b277';
    ctx.fillRect(x - 12, y - 24, 24, 24);
  }
}

function drawCoins(ctx: CanvasRenderingContext2D, world: VillageWorld, time: number): void {
  for (const coin of world.coins) {
    const y = coin.y - 8 + Math.sin(time / 180 + coin.x) * 3;
    ctx.fillStyle = '#edca67';
    ctx.beginPath();
    ctx.ellipse(coin.x, y, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff2aa';
    ctx.fillRect(coin.x - 2, y - 7, 3, 12);
  }
}

function drawMinimap(ctx: CanvasRenderingContext2D, world: VillageWorld): void {
  const x = WORLD_WIDTH - 250;
  const y = WORLD_HEIGHT - 82;
  ctx.fillStyle = 'rgba(24, 38, 32, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, 220, 54, 8);
  ctx.fill();
  ctx.strokeStyle = '#87978a';
  ctx.stroke();
  ctx.fillStyle = '#d6d9bd';
  ctx.font = '11px Georgia';
  ctx.fillText('PUEBLO NUEVO', x + 18, y + 22);
  ctx.fillStyle = '#d7b86c';
  ctx.beginPath();
  ctx.arc(x + 18 + (world.player.x / WORLD_WIDTH) * 170, y + 40, 4, 0, Math.PI * 2);
  ctx.fill();
}
