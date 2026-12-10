export type Direction = 'up' | 'down' | 'left' | 'right';
export type ShopKind = 'weapon' | 'medicine' | 'general';

export type WorldBuilding = {
  id: string;
  name: string;
  subtitle: string;
  kind: ShopKind | 'home' | 'church' | 'station';
  x: number;
  y: number;
  w: number;
  h: number;
};

export type Plant = { x: number; y: number; hits: number };
type CollisionRect = { x: number; y: number; w: number; h: number };

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 896;

export class VillageWorld {
  player = { x: 640, y: 500 };
  facing: Direction = 'down';
  gold = 25;
  inventory = { potion: 1, shield: false, sword: false, axe: false };
  coins: Array<{ x: number; y: number }> = [];
  plants: Plant[] = [];
  bridgeSecretOpen = false;
  message = 'Bienvenido a Pueblo Nuevo.';
  activeShop: WorldBuilding | null = null;
  nearbyBuilding: WorldBuilding | null = null;
  rewardPending = false;
  hasVisitedDungeon = false;
  private readonly collisionRects: CollisionRect[] = [];
  private plantAttackCooldown = 0;
  private collisionsLoaded = false;

  readonly buildings: WorldBuilding[] = [
    {
      id: 'home',
      name: 'Casa Álvarez',
      subtitle: 'Tu hogar',
      kind: 'home',
      x: 98,
      y: 105,
      w: 235,
      h: 165,
    },
    {
      id: 'weapon',
      name: 'Casa del Herrero',
      subtitle: 'Armas y accesorios',
      kind: 'weapon',
      x: 440,
      y: 88,
      w: 210,
      h: 152,
    },
    {
      id: 'medicine',
      name: 'Casa de Sanación',
      subtitle: 'Pociones y remedios',
      kind: 'medicine',
      x: 760,
      y: 96,
      w: 210,
      h: 145,
    },
    {
      id: 'general',
      name: 'Mercado Sol',
      subtitle: 'Productos cotidianos',
      kind: 'general',
      x: 1044,
      y: 120,
      w: 170,
      h: 130,
    },
    {
      id: 'church',
      name: 'Iglesia de la Aurora',
      subtitle: 'Campanario de la plaza',
      kind: 'church',
      x: 985,
      y: 322,
      w: 220,
      h: 180,
    },
    {
      id: 'station',
      name: 'Jefatura de Pueblo Nuevo',
      subtitle: 'Guardia de Pueblo Nuevo',
      kind: 'station',
      x: 55,
      y: 336,
      w: 210,
      h: 155,
    },
  ];

  constructor() {
    void this.loadTiledCollisions();
  }

  update(dt: number, directions: ReadonlySet<Direction>, action: boolean, attack: boolean): void {
    this.plantAttackCooldown = Math.max(0, this.plantAttackCooldown - dt);
    let dx = 0;
    let dy = 0;
    for (const direction of directions) {
      const vector = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[direction];
      dx += vector[0];
      dy += vector[1];
      this.facing = direction;
    }
    const length = Math.hypot(dx, dy);
    if (length) this.move((dx / length) * 150 * dt, (dy / length) * 150 * dt);

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const coin = this.coins[i];
      if (Math.hypot(coin.x - this.player.x, coin.y - this.player.y) < 28) {
        this.coins.splice(i, 1);
        this.gold++;
        this.message = 'Recogiste una moneda.';
      }
    }

    if (attack && this.plantAttackCooldown === 0) {
      this.plantAttackCooldown = 0.28;
      this.hitNearbyPlant();
    }
    this.nearbyBuilding = this.getNearbyBuilding();
    if (action && this.nearbyBuilding) this.enterBuilding(this.nearbyBuilding);
  }

  enterBuilding(building: WorldBuilding): void {
    if (building.kind === 'home') {
      this.message = 'Tu hogar. Aquí descansas y guardas tu aventura.';
      return;
    }
    if (building.kind === 'church') {
      this.message = 'Las campanas suenan sobre la plaza.';
      return;
    }
    if (building.kind === 'station') {
      this.message = 'La jefatura protege las entradas del pueblo.';
      return;
    }
    this.activeShop = building;
  }

  closeShop(): void {
    this.activeShop = null;
  }

  buyItem(item: 'potion' | 'ironSword' | 'woodShield' | 'food'): void {
    const price =
      item === 'potion' ? 20 : item === 'ironSword' ? 80 : item === 'woodShield' ? 65 : 10;
    if (this.gold < price) {
      this.message = 'No tienes suficientes monedas.';
      return;
    }
    this.gold -= price;
    if (item === 'potion') this.inventory.potion++;
    if (item === 'ironSword') this.inventory.sword = true;
    if (item === 'woodShield') this.inventory.shield = true;
    this.message =
      item === 'ironSword'
        ? 'Compraste una espada de hierro.'
        : item === 'woodShield'
          ? 'Compraste un escudo de madera.'
          : item === 'potion'
            ? 'Compraste una poción.'
            : 'Compraste provisiones.';
  }

  chooseDungeonReward(reward: 'sword' | 'shield' | 'axe'): void {
    if (reward === 'sword') this.inventory.sword = true;
    if (reward === 'shield') this.inventory.shield = true;
    if (reward === 'axe') this.inventory.axe = true;
    this.rewardPending = false;
    this.message = `Equipaste ${reward === 'sword' ? 'la espada' : reward === 'shield' ? 'el escudo' : 'el hacha'} de la primera mazmorra.`;
  }

  get dungeonAccess(): boolean {
    return this.bridgeSecretOpen;
  }

  private move(dx: number, dy: number): void {
    const nextX = this.player.x + dx;
    const nextY = this.player.y + dy;
    if (this.canStand(nextX, this.player.y)) this.player.x = nextX;
    if (this.canStand(this.player.x, nextY)) this.player.y = nextY;
  }

  private canStand(x: number, y: number): boolean {
    if (x < 20 || x > WORLD_WIDTH - 20 || y < 250 || y > WORLD_HEIGHT - 25) return false;
    if (this.collisionsLoaded) {
      const radius = 14;
      return !this.collisionRects.some(
        (rect) =>
          x + radius > rect.x &&
          x - radius < rect.x + rect.w &&
          y + radius > rect.y &&
          y - radius < rect.y + rect.h,
      );
    }
    if (x > 935 && x < 1005 && y > 310 && y < 640) return false;
    return true;
  }

  private getNearbyBuilding(): WorldBuilding | null {
    for (const building of this.buildings) {
      const cx = building.x + building.w / 2;
      const cy = building.y + building.h;
      if (Math.hypot(this.player.x - cx, this.player.y - cy) < 82) return building;
    }
    return null;
  }

  private hitNearbyPlant(): void {
    const nearby = this.plants
      .filter((plant) => Math.hypot(plant.x - this.player.x, plant.y - this.player.y) < 55)
      .sort(
        (a, b) =>
          Math.hypot(a.x - this.player.x, a.y - this.player.y) -
          Math.hypot(b.x - this.player.x, b.y - this.player.y),
      );
    const plant = nearby[0];
    if (!plant) return;

    plant.hits++;
    if (plant.hits >= 3) {
      this.coins.push({ x: plant.x, y: plant.y });
      this.plants = this.plants.filter((current) => current !== plant);
      this.message = 'Rompiste el arbusto. Una moneda quedó en el suelo.';
    }

    const remainingPlants = this.plants.filter((p) => p.x < 300);
    if (remainingPlants.length === 0 && !this.bridgeSecretOpen) {
      this.bridgeSecretOpen = true;
      this.message = 'Descubriste una entrada secreta bajo el puente.';
    }
  }

  private async loadTiledCollisions(): Promise<void> {
    try {
      const response = await fetch('/assets/town-world/tiled/sample_town.tmx');
      if (!response.ok) return;
      const text = await response.text();
      const xml = new DOMParser().parseFromString(text, 'application/xml');
      const scale = 2;
      const tileSize = 16 * scale;

      for (const object of Array.from(xml.querySelectorAll('objectgroup[name="objects"] object'))) {
        const name = object.getAttribute('name') || '';
        const x = Number(object.getAttribute('x') || 0) * scale;
        const y = Number(object.getAttribute('y') || 0) * scale;
        const w = Number(object.getAttribute('width') || 16) * scale;
        const h = Number(object.getAttribute('height') || 16) * scale;

        if (name === 'bush_sway' || name === 'bush_flowers' || name === 'bush') {
          const exists = this.plants.some(
            (plant) => Math.abs(plant.x - x - w / 2) < 20 && Math.abs(plant.y - y - h / 2) < 20,
          );
          if (!exists) this.plants.push({ x: x + w / 2, y: y + h / 2, hits: 0 });
          continue;
        }

        const solid =
          name.includes('tree') ||
          name.includes('rock') ||
          name.includes('well') ||
          name.includes('fountain') ||
          name.includes('stall') ||
          name.includes('bench') ||
          name.includes('windmill') ||
          name.includes('tent') ||
          name.includes('barrel') ||
          name.includes('crate') ||
          name.includes('sack') ||
          name.includes('cart');
        if (solid) this.collisionRects.push({ x, y, w: w * 0.8, h: h * 0.8 });
      }

      for (const layer of Array.from(xml.querySelectorAll('layer'))) {
        const name = layer.getAttribute('name') || '';
        if (name !== 'ground' && name !== 'buildings') continue;
        const data = layer.querySelector('data');
        if (!data) continue;
        const values = (data.textContent || '')
          .split(',')
          .map((value) => Number(value.trim()))
          .filter(Number.isFinite);
        const width = Number(layer.getAttribute('width') || 40);
        values.forEach((gid, index) => {
          const col = index % width;
          const row = Math.floor(index / width);
          const solidWater = name === 'ground' && gid >= 58 && gid <= 109;
          const solidBuilding = name === 'buildings' && gid >= 154;
          if (solidWater || solidBuilding) {
            this.collisionRects.push({
              x: col * tileSize,
              y: row * tileSize,
              w: tileSize,
              h: tileSize,
            });
          }
        });
      }
      const playerStartsBlocked = this.collisionRects.some(
        (rect) =>
          this.player.x + 10 > rect.x &&
          this.player.x - 10 < rect.x + rect.w &&
          this.player.y + 10 > rect.y &&
          this.player.y - 10 < rect.y + rect.h,
      );
      this.collisionsLoaded = !playerStartsBlocked;
    } catch {
      this.collisionsLoaded = false;
    }
  }
}
