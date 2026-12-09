import { VillageWorld, WORLD_HEIGHT, WORLD_WIDTH } from './world';

const villageImage = new Image();
villageImage.src = '/assets/town-world/preview/sample_town_2x.png';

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

  drawPlants(ctx, world, time);
  drawCoins(ctx, world, time);
  drawHouseSigns(ctx);
  drawPlayer(ctx, world, time);
  drawMinimap(ctx, world);
}

function drawPlayer(ctx: CanvasRenderingContext2D, world: VillageWorld, time: number): void {
  const x = world.player.x;
  const y = world.player.y;
  ctx.fillStyle = 'rgba(19, 35, 28, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 18, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (characterImage.complete) {
    ctx.drawImage(characterImage, Math.round(x - 24), Math.round(y - 38), 48, 48);
  } else {
    ctx.fillStyle = '#d8b277';
    ctx.fillRect(x - 12, y - 24, 24, 24);
  }
}

function drawHouseSigns(ctx: CanvasRenderingContext2D): void {
  const signs = [
    ['Casa Álvarez', 88, 290],
    ['Casa Rivera', 310, 290],
    ['Casa Moreno', 560, 290],
    ['Casa Beltrán', 760, 290],
    ['Casa Navarro', 1040, 290],
  ] as const;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [name, x, y] of signs) {
    const width = 118;
    ctx.fillStyle = '#5a4935';
    ctx.fillRect(x - width / 2, y - 10, width, 23);
    ctx.fillStyle = '#3e3429';
    ctx.fillRect(x - width / 2 - 3, y - 13, 6, 29);
    ctx.fillRect(x + width / 2 - 3, y - 13, 6, 29);
    ctx.fillStyle = '#efe2bd';
    ctx.font = 'bold 12px Georgia';
    ctx.fillText(name, x, y + 2);
  }
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';
}

function drawPlants(ctx: CanvasRenderingContext2D, world: VillageWorld, time: number): void {
  for (const plant of world.plants) {
    const shake = plant.hits ? Math.sin(time / 55) * 2 : 0;
    ctx.fillStyle = '#3f7444';
    ctx.fillRect(plant.x - 3 + shake, plant.y - 3, 6, 21);
    ctx.fillStyle = '#68a45d';
    ctx.beginPath();
    ctx.ellipse(plant.x - 9 + shake, plant.y - 3, 10, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(plant.x + 9 + shake, plant.y - 3, 10, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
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
