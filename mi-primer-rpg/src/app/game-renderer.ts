import { Game, MAP, TILE } from './game';

export function renderGame(ctx: CanvasRenderingContext2D, game: Game, time: number): void {
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < MAP.length; y++) {
    for (let x = 0; x < MAP[y].length; x++) {
      const px = x * TILE,
        py = y * TILE;
      if (MAP[y][x] === '#') {
        ctx.fillStyle = '#26323a';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = '#39454b';
        ctx.fillRect(px, py, TILE, 5);
        ctx.fillStyle = '#1c282f';
        ctx.fillRect(px, py + 26, TILE, 6);
        ctx.fillStyle = '#303d43';
        ctx.fillRect(px + (y % 2 ? 0 : 15), py + 7, 2, 18);
        if ((x === 0 || x === 19) && (y === 3 || y === 10)) {
          ctx.fillStyle = '#785c3c';
          ctx.fillRect(px + 13, py + 14, 6, 9);
          ctx.fillStyle = '#e0ab59';
          ctx.fillRect(px + 12, py + 7, 8, 8);
          ctx.fillStyle = '#f6d794';
          ctx.fillRect(px + 14, py + 5, 4, 7);
        }
      } else {
        ctx.fillStyle = (x + y) % 2 ? '#526051' : '#596858';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = '#687564';
        ctx.fillRect(px + ((x * 7 + y * 11) % 22) + 3, py + 7, 3, 2);
        ctx.fillStyle = '#48574b';
        ctx.fillRect(px + 5, py + 24, 7, 2);
        if ((x * 13 + y * 7) % 9 === 0) {
          ctx.fillStyle = '#74846b';
          ctx.fillRect(px + 20, py + 18, 2, 5);
          ctx.fillRect(px + 23, py + 20, 2, 3);
        }
      }
    }
  }
  const exit = game.exit;
  ctx.fillStyle = game.exitOpen ? '#d5bd79' : '#35434a';
  ctx.fillRect(exit.x - 13, exit.y - 13, 26, 26);
  ctx.fillStyle = '#192c32';
  ctx.fillRect(exit.x - 9, exit.y - 9, 18, 18);
  ctx.fillStyle = game.exitOpen ? '#eddaa0' : '#67716b';
  for (let i = 0; i < 3; i++) ctx.fillRect(exit.x - 6, exit.y - 5 + i * 5, 12, 2);

  for (const chest of game.chests) {
    const x = Math.round(chest.x),
      y = Math.round(chest.y);
    ctx.fillStyle = '#3b2521';
    ctx.fillRect(x - 11, y - 7, 22, 16);
    ctx.fillStyle = chest.opened ? '#70513a' : '#a66c35';
    ctx.fillRect(x - 9, y - 9, 18, 13);
    ctx.fillStyle = '#e9c775';
    ctx.fillRect(x - 2, y - 5, 4, 5);
  }
  for (const enemy of game.enemies) {
    const x = Math.round(enemy.x),
      y = Math.round(enemy.y);
    ctx.fillStyle = '#263d37';
    ctx.fillRect(x - 11, y + 9, 22, 4);
    ctx.fillStyle = enemy.kind === 'slime' ? '#78bc89' : '#9b9855';
    ctx.fillRect(x - 10, y - 7, 20, 17);
    ctx.fillRect(x - 7, y - 10, 14, 3);
    if (enemy.kind === 'goblin') {
      ctx.fillStyle = '#777c45';
      ctx.fillRect(x - 13, y - 7, 4, 5);
      ctx.fillRect(x + 9, y - 7, 4, 5);
      ctx.fillStyle = '#655344';
      ctx.fillRect(x - 8, y + 6, 16, 3);
    } else {
      ctx.fillStyle = '#acd3a1';
      ctx.fillRect(x - 7, y - 7, 5, 2);
    }
    ctx.fillStyle = '#263a35';
    ctx.fillRect(x - 6, y - 3, 3, 3);
    ctx.fillRect(x + 3, y - 3, 3, 3);
    if (enemy.hp < enemy.maxHp) {
      ctx.fillStyle = '#2c292b';
      ctx.fillRect(x - 12, y - 17, 24, 3);
      ctx.fillStyle = '#e18a78';
      ctx.fillRect(x - 12, y - 17, (24 * enemy.hp) / enemy.maxHp, 3);
    }
  }
  const x = Math.round(game.player.x),
    y = Math.round(game.player.y);
  ctx.fillStyle = '#263d37';
  ctx.fillRect(x - 10, y + 10, 20, 4);
  if (!game.invulnerable || Math.floor(time / 100) % 2 === 0) {
    ctx.fillStyle = '#233143';
    ctx.fillRect(x - 8, y + 5, 6, 8);
    ctx.fillRect(x + 2, y + 5, 6, 8);
    ctx.fillStyle = '#d2a872';
    ctx.fillRect(x - 7, y - 10, 14, 10);
    ctx.fillStyle = '#513c32';
    ctx.fillRect(x - 8, y - 12, 16, 5);
    ctx.fillStyle = '#6e9fac';
    ctx.fillRect(x - 9, y, 18, 10);
    ctx.fillStyle = '#d5c08b';
    ctx.fillRect(x - 2, y + 1, 4, 8);
    ctx.fillStyle = '#314b56';
    ctx.fillRect(x - 9, y + 2, 3, 7);
    ctx.fillRect(x + 6, y + 2, 3, 7);
    ctx.fillStyle = '#2c292b';
    if (game.facing !== 'up') {
      ctx.fillRect(x - 4, y - 6, 2, 2);
      ctx.fillRect(x + 2, y - 6, 2, 2);
    }
  }
  if (game.attackTimer > 0) {
    const offsets = { up: [0, -25], down: [0, 25], left: [-25, 0], right: [25, 0] };
    const [ox, oy] = offsets[game.facing];
    ctx.fillStyle = '#f9e4a4';
    if (ox) ctx.fillRect(x + ox - 8, y - 2, 16, 4);
    else ctx.fillRect(x - 2, y + oy - 8, 4, 16);
  }
}
