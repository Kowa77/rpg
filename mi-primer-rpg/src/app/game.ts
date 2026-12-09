export type Direction = 'up' | 'down' | 'left' | 'right';
type Point = { x: number; y: number };
type Enemy = Point & { hp: number; maxHp: number; cooldown: number; kind: 'slime' | 'goblin' };
type Chest = Point & { opened: boolean };

export const TILE = 32;
export const MAP = [
  '####################',
  '#..................#',
  '#..##..............#',
  '#..##......##......#',
  '#..........##......#',
  '#..................#',
  '#......##..........#',
  '#......##.....##...#',
  '#.............##...#',
  '#..................#',
  '#...##.............#',
  '#...##......##.....#',
  '#...........##.....#',
  '#..................#',
  '####################',
];

const center = (x: number, y: number): Point => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const vectors: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export class Game {
  floor = 1;
  level = 1;
  xp = 0;
  xpNext = 50;
  gold = 10;
  hp = 100;
  maxHp = 100;
  attackPower = 25;
  potions = 2;
  player = center(2, 2);
  facing: Direction = 'down';
  enemies: Enemy[] = [];
  chests: Chest[] = [];
  exit = center(18, 13);
  attackTimer = 0;
  invulnerable = 0;
  message = 'Explora la mazmorra y derrota a sus guardianes.';
  private attackCooldown = 0;

  constructor() {
    this.createFloor();
  }

  get dead(): boolean {
    return this.hp <= 0;
  }
  get exitOpen(): boolean {
    return this.enemies.length === 0;
  }

  update(dt: number, directions: ReadonlySet<Direction>, attacking: boolean): void {
    if (this.dead) return;
    dt = Math.min(Math.max(dt, 0), 0.05);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);

    let dx = 0;
    let dy = 0;
    for (const direction of directions) {
      dx += vectors[direction].x;
      dy += vectors[direction].y;
      this.facing = direction;
    }
    const length = Math.hypot(dx, dy);
    if (length) this.move(this.player, (dx / length) * 110 * dt, (dy / length) * 110 * dt);
    if (attacking) this.attack();

    for (const enemy of this.enemies) {
      enemy.cooldown = Math.max(0, enemy.cooldown - dt);
      const gap = distance(enemy, this.player);
      if (gap < 145 && gap > 22) {
        const speed = enemy.kind === 'slime' ? 39 : 52;
        this.move(
          enemy,
          ((this.player.x - enemy.x) / gap) * speed * dt,
          ((this.player.y - enemy.y) / gap) * speed * dt,
        );
      }
      if (distance(enemy, this.player) < 24 && enemy.cooldown === 0 && this.invulnerable === 0) {
        const damage = 8 + this.floor * 2;
        this.hp = Math.max(0, this.hp - damage);
        this.invulnerable = 0.8;
        enemy.cooldown = 1;
        this.message = this.dead
          ? 'Has caído. Tu aventura puede comenzar de nuevo.'
          : `¡Te alcanzaron! Pierdes ${damage} de vida.`;
      }
    }

    for (const chest of this.chests) {
      if (!chest.opened && distance(chest, this.player) < 22) {
        chest.opened = true;
        const reward = 15 + this.floor * 10;
        this.gold += reward;
        this.message = `¡Cofre encontrado! Consigues ${reward} de oro.`;
      }
    }
    if (this.exitOpen && distance(this.exit, this.player) < 20) {
      this.floor++;
      this.createFloor();
      this.message = `Desciendes al piso ${this.floor}. La aventura continúa.`;
    }
  }

  usePotion(): void {
    if (this.dead || this.potions === 0 || this.hp === this.maxHp) return;
    this.potions--;
    const heal = Math.round(this.maxHp * 0.4);
    this.hp = Math.min(this.maxHp, this.hp + heal);
    this.message = `Usas una poción y recuperas hasta ${heal} de vida.`;
  }

  buyPotion(): void {
    if (this.dead || this.gold < 20) return;
    this.gold -= 20;
    this.potions++;
    this.message = 'Compraste una poción por 20 de oro.';
  }

  private attack(): void {
    if (this.attackCooldown > 0) return;
    this.attackCooldown = 0.4;
    this.attackTimer = 0.16;
    const direction = vectors[this.facing];
    for (const enemy of [...this.enemies]) {
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      if (Math.hypot(dx, dy) <= 48 && dx * direction.x + dy * direction.y >= 0) {
        enemy.hp -= this.attackPower;
        if (enemy.hp <= 0) {
          this.enemies = this.enemies.filter((current) => current !== enemy);
          this.gold += 10 + this.floor * 5;
          this.xp += 25;
          this.message = this.exitOpen
            ? '¡Guardianes derrotados! La salida está abierta.'
            : 'Enemigo derrotado. Ganas experiencia y oro.';
          if (this.xp >= this.xpNext) {
            this.xp -= this.xpNext;
            this.xpNext = Math.round(this.xpNext * 1.4);
            this.level++;
            this.maxHp += 20;
            this.hp = this.maxHp;
            this.attackPower += 4;
            this.message = `¡Nivel ${this.level}! Tu vida y tu ataque aumentan.`;
          }
        }
      }
    }
  }

  private createFloor(): void {
    this.player = center(2, 2);
    this.facing = 'down';
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.invulnerable = 0;
    const hp = 50 + (this.floor - 1) * 15;
    this.enemies = [
      { ...center(8, 3), hp, maxHp: hp, cooldown: 0, kind: 'slime' },
      { ...center(15, 5), hp, maxHp: hp, cooldown: 0, kind: 'goblin' },
      { ...center(9, 10), hp, maxHp: hp, cooldown: 0, kind: 'slime' },
      { ...center(16, 11), hp, maxHp: hp, cooldown: 0, kind: 'goblin' },
    ];
    this.chests = [
      { ...center(5, 5), opened: false },
      { ...center(16, 9), opened: false },
    ];
  }

  private move(entity: Point, dx: number, dy: number): void {
    if (this.canStand(entity.x + dx, entity.y)) entity.x += dx;
    if (this.canStand(entity.x, entity.y + dy)) entity.y += dy;
  }

  private canStand(x: number, y: number): boolean {
    const radius = 9;
    return [-radius, radius].every((ox) =>
      [-radius, radius].every((oy) => {
        const row = MAP[Math.floor((y + oy) / TILE)];
        return row !== undefined && row[Math.floor((x + ox) / TILE)] === '.';
      }),
    );
  }
}
