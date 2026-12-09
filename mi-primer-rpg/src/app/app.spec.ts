import { Game, MAP, TILE } from './game';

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
