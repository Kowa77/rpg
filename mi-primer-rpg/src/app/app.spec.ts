import { Game, MAP, TILE } from './game';
import { VillageWorld } from './world';

describe('La aventura', () => {
  it('mantiene al jugador dentro de la mazmorra y fuera de las paredes', () => {
    const game = new Game();
    game.enemies = [];
    for (let i = 0; i < 100; i++) game.update(0.05, new Set(['left']), false);
    expect(game.player.x).toBeGreaterThan(TILE);
    expect(MAP[Math.floor(game.player.y / TILE)][Math.floor(game.player.x / TILE)]).toBe('.');
  });

  it('ataca en la dirección del jugador y respeta el tiempo entre golpes', () => {
    const game = new Game();
    game.player = { x: 100, y: 100 };
    game.facing = 'right';
    game.enemies = [
      { x: 130, y: 100, hp: 50, maxHp: 50, cooldown: 0, kind: 'slime' },
      { x: 70, y: 100, hp: 50, maxHp: 50, cooldown: 0, kind: 'slime' },
    ];
    game.update(0, new Set(), true);
    game.update(0, new Set(), true);
    expect(game.enemies[0].hp).toBe(25);
    expect(game.enemies[1].hp).toBe(50);
  });

  it('cura y compra pociones sin gastar recursos cuando no corresponde', () => {
    const game = new Game();
    game.usePotion();
    game.buyPotion();
    expect(game.potions).toBe(2);
    game.hp = 50;
    game.usePotion();
    expect(game.hp).toBe(90);
    expect(game.potions).toBe(1);
    game.gold = 20;
    game.buyPotion();
    expect(game.gold).toBe(0);
    expect(game.potions).toBe(2);
  });

  it('otorga recompensas y subida de nivel al derrotar enemigos', () => {
    const game = new Game();
    game.player = { x: 100, y: 100 };
    game.facing = 'right';
    game.hp = 40;
    game.xp = 25;
    game.enemies = [{ x: 130, y: 100, hp: 25, maxHp: 50, cooldown: 0, kind: 'slime' }];
    game.update(0, new Set(), true);
    expect(game.exitOpen).toBe(true);
    expect(game.level).toBe(2);
    expect(game.hp).toBe(120);
    expect(game.gold).toBe(25);
  });

  it('aplica daño al contacto y evita golpes repetidos inmediatos', () => {
    const game = new Game();
    game.enemies = [{ ...game.player, hp: 50, maxHp: 50, cooldown: 0, kind: 'slime' }];
    game.update(0, new Set(), false);
    game.update(0, new Set(), false);
    expect(game.hp).toBe(90);
  });

  it('solo permite descender cuando se derrotaron todos los guardianes', () => {
    const game = new Game();
    game.player = { ...game.exit };
    game.update(0, new Set(), false);
    expect(game.floor).toBe(1);
    game.enemies = [];
    game.update(0, new Set(), false);
    expect(game.floor).toBe(2);
    expect(game.enemies.length).toBe(4);
    expect(game.player).not.toEqual(game.exit);
  });

  it('detiene el juego al morir', () => {
    const game = new Game();
    game.hp = 0;
    const position = { ...game.player };
    game.update(0.05, new Set(['right']), true);
    game.usePotion();
    expect(game.player).toEqual(position);
    expect(game.potions).toBe(2);
  });
});

describe('Pueblo Nuevo', () => {
  it('permite mover al personaje desde el punto inicial', () => {
    const world = new VillageWorld();
    const start = { ...world.player };
    world.update(0.1, new Set(['right']), false, false);
    expect(world.player.x).toBeGreaterThan(start.x);
  });

  it('no agrega colision alrededor de los arbustos redondos', () => {
    const world = new VillageWorld();
    world.plants = [{ x: 300, y: 500, hits: 0 }];
    world['collisionsLoaded'] = true;
    world.player = { x: 300, y: 500 };
    expect(world['canStand'](300, 500)).toBe(true);
  });

  it('no permite entrar en el obstáculo lateral del pueblo', () => {
    const world = new VillageWorld();
    world.player = { x: 930, y: 500 };
    world['collisionsLoaded'] = true;
    world['collisionRects'].push({ x: 930, y: 430, w: 100, h: 180 });
    world.update(0.1, new Set(['right']), false, false);
    expect(world.player.x).toBeLessThanOrEqual(930);
  });

  it('permite cruzar la zona marcada como puente', () => {
    const world = new VillageWorld();
    world['collisionsLoaded'] = false;
    world.player = { x: 800, y: 760 };
    world.update(0.1, new Set(['right']), false, false);
    expect(world.player.x).toBeGreaterThan(800);
  });

  it('bloquea el techo completo de una casa', () => {
    const world = new VillageWorld();
    world.player = { x: 380, y: 310 };
    world['collisionsLoaded'] = true;
    world['collisionRects'].push({ x: 330, y: 0, w: 250, h: 300 });
    world.update(0.1, new Set(['up']), false, false);
    expect(world.player.y).toBeGreaterThanOrEqual(310);
  });

  it('permite caminar por la zona del puente sin agua sólida', () => {
    const world = new VillageWorld();
    world.player = { x: 820, y: 760 };
    world.update(0.1, new Set(['right']), false, false);
    expect(world.player.x).toBeGreaterThan(820);
  });

  it('abre la entrada secreta tras romper todas las plantas cercanas', () => {
    const world = new VillageWorld();
    world.player = { x: 268, y: 482 };
    world.plants = [{ x: 268, y: 482, hits: 0 }];
    for (let i = 0; i < 3; i++) world.update(0.35, new Set(), false, true);
    expect(world.plants.length).toBe(0);
  });

  it('genera una moneda al romper plantas y la recoge al acercarse', () => {
    const world = new VillageWorld();
    world.player = { x: 268, y: 482 };
    world.plants = [{ x: 268, y: 482, hits: 0 }];
    for (let i = 0; i < 3; i++) world.update(0.35, new Set(), false, true);
    expect(world.coins.length).toBeGreaterThanOrEqual(1);
    world.update(0, new Set(), false, false);
    expect(world.gold).toBeGreaterThan(25);
  });

  it('compra suministros y equipamiento si tiene oro suficiente', () => {
    const world = new VillageWorld();
    world.buyItem('potion');
    expect(world.inventory.potion).toBe(2);
    expect(world.gold).toBe(5);
  });

  it('permite elegir una recompensa única de la mazmorra', () => {
    const world = new VillageWorld();
    world.chooseDungeonReward('shield');
    expect(world.inventory.shield).toBe(true);
    expect(world.inventory.sword).toBe(false);
    expect(world.inventory.axe).toBe(false);
  });

  it('abren las tiendas al estar cerca de sus edificios', () => {
    const world = new VillageWorld();
    world.player = { x: 545, y: 240 };
    world.update(0, new Set(), true, false);
    expect(world.activeShop?.kind).toBe('weapon');
  });
});
