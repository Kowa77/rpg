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

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 800;

export class VillageWorld {
  player = { x: 640, y: 500 };
  facing: Direction = 'down';
  gold = 25;
  inventory = { potion: 1, shield: false, sword: false, axe: false };
  coins: Array<{ x: number; y: number }> = [];
  plants: Plant[] = [
    { x: 268, y: 482, hits: 0 },
    { x: 244, y: 486, hits: 0 },
    { x: 218, y: 480, hits: 0 },
    { x: 193, y: 492, hits: 0 },
    { x: 410, y: 624, hits: 0 },
    { x: 438, y: 628, hits: 0 },
  ];
  bridgeSecretOpen = false;
  message = 'Bienvenido a Pueblo Nuevo.';
  activeShop: WorldBuilding | null = null;
  nearbyBuilding: WorldBuilding | null = null;
  rewardPending = false;
  hasVisitedDungeon = false;

  readonly buildings: WorldBuilding[] = [
    {
      id: 'home',
      name: 'Casa del Aventurero',
      subtitle: 'Tu hogar',
      kind: 'home',
      x: 98,
      y: 105,
      w: 235,
      h: 165,
    },
    {
      id: 'weapon',
      name: 'Armería El Acero',
      subtitle: 'Armas y accesorios',
      kind: 'weapon',
      x: 440,
      y: 88,
      w: 210,
      h: 152,
    },
    {
      id: 'medicine',
      name: 'Enfermería',
      subtitle: 'Pociones y remedios',
      kind: 'medicine',
      x: 760,
      y: 96,
      w: 210,
      h: 145,
    },
    {
      id: 'general',
      name: 'Tienda de Pueblo',
      subtitle: 'Productos cotidianos',
      kind: 'general',
      x: 1044,
      y: 120,
      w: 170,
      h: 130,
    },
    {
      id: 'church',
      name: 'Iglesia',
      subtitle: 'Campanario de la plaza',
      kind: 'church',
      x: 985,
      y: 322,
      w: 220,
      h: 180,
    },
    {
      id: 'station',
      name: 'Jefatura',
      subtitle: 'Guardia de Pueblo Nuevo',
      kind: 'station',
      x: 55,
      y: 336,
      w: 210,
      h: 155,
    },
  ];

  update(dt: number, directions: ReadonlySet<Direction>, action: boolean, attack: boolean): void {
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

    if (attack) this.hitNearbyPlant();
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
    for (const building of this.buildings) {
      if (
        x > building.x - 12 &&
        x < building.x + building.w + 12 &&
        y > building.y - 12 &&
        y < building.y + building.h + 12
      )
        return false;
    }
    if (y > 610 && y < 690 && (x < 230 || x > 1000)) return false;
    if (y > 610 && y < 690 && x > 300 && x < 930 && (x < 348 || x > 882)) return false;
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
    for (const plant of this.plants) {
      if (Math.hypot(plant.x - this.player.x, plant.y - this.player.y) < 55) {
        plant.hits++;
        if (plant.hits >= 3) {
          this.coins.push({ x: plant.x, y: plant.y });
          this.plants = this.plants.filter((current) => current !== plant);
          this.message = 'Las plantas cedieron. Una moneda quedó en el suelo.';
        }
        const remainingPlants = this.plants.filter((p) => p.x < 300);
        if (remainingPlants.length === 0 && !this.bridgeSecretOpen) {
          this.bridgeSecretOpen = true;
          this.message = 'Descubriste una entrada secreta bajo el puente.';
        }
      }
    }
  }
}
