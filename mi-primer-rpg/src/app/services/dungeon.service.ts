import { Injectable, inject, signal, computed } from '@angular/core';
import { DungeonTile, TileType } from '../models/rpg.models';
import { CombatService } from './combat.service';

@Injectable({
  providedIn: 'root'
})
export class DungeonService {
  private readonly combat = inject(CombatService);
  readonly gridSize = 5;

  // Estado de la mazmorra
  readonly floor = signal<number>(1);
  readonly grid = signal<DungeonTile[][]>([]);
  readonly playerPos = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  readonly inCombat = signal<boolean>(false);

  // Calcula si una casilla es adyacente al jugador (arriba, abajo, izq, der)
  canMoveTo(x: number, y: number): boolean {
    if (this.inCombat() || this.combat.isPlayerDead()) return false;
    const current = this.playerPos();
    const distance = Math.abs(current.x - x) + Math.abs(current.y - y);
    return distance === 1;
  }

  constructor() {
    this.generateFloor(1);
  }

  generateFloor(floorNumber: number): void {
    this.floor.set(floorNumber);
    this.playerPos.set({ x: 0, y: 0 });
    this.inCombat.set(false);

    const newGrid: DungeonTile[][] = [];

    for (let y = 0; y < this.gridSize; y++) {
      const row: DungeonTile[] = [];
      for (let x = 0; x < this.gridSize; x++) {
        row.push({
          x,
          y,
          type: this.randomTileType(x, y),
          revealed: false,
          visited: false
        });
      }
      newGrid.push(row);
    }

    // Colocamos la escalera de salida en la esquina opuesta (4, 4)
    newGrid[this.gridSize - 1][this.gridSize - 1].type = 'exit';
    newGrid[0][0].visited = true;

    this.grid.set(newGrid);
    this.revealAround(0, 0);
  }

  movePlayer(x: number, y: number): void {
    if (!this.canMoveTo(x, y)) return;

    this.playerPos.set({ x, y });
    this.revealAround(x, y);

    const tile = this.grid()[y][x];
    if (tile.visited) return; // Si ya pisaste esta casilla antes, no pasa nada nuevo

    // Marcamos como visitada
    this.updateTile(x, y, { visited: true });

    // Ejecutamos el evento según lo que haya en la casilla
    switch (tile.type) {
      case 'enemy':
        this.combat.startEncounter(this.floor());
        this.inCombat.set(true);
        break;

      case 'chest':
        const goldFound = 15 + this.floor() * 10;
        this.combat.addGold(goldFound);
        break;

      case 'trap':
        const trapDamage = 10 + this.floor() * 3;
        this.combat.takeTrapDamage(trapDamage);
        break;

      case 'exit':
        this.combat.logMessage(`🚪 Encontraste la escalera al Piso ${this.floor() + 1}.`);
        break;
    }
  }

  descendFloor(): void {
    const currentTile = this.grid()[this.playerPos().y][this.playerPos().x];
    if (currentTile.type !== 'exit') return;

    const nextFloor = this.floor() + 1;
    this.combat.logMessage(`⬇️ Desciendes al Piso ${nextFloor}...`);
    this.generateFloor(nextFloor);
  }

  finishCombat(): void {
    this.inCombat.set(false);
  }

  resetDungeon(): void {
    this.combat.resetGame();
    this.generateFloor(1);
  }

  // --- Métodos auxiliares ---

  private randomTileType(x: number, y: number): TileType {
    if (x === 0 && y === 0) return 'empty'; // Inicio siempre seguro
    const roll = Math.random();
    if (roll < 0.35) return 'enemy'; // 35% enemigo
    if (roll < 0.55) return 'chest'; // 20% cofre
    if (roll < 0.70) return 'trap';  // 15% trampa
    return 'empty';                  // 30% vacío
  }

  private revealAround(centerX: number, centerY: number): void {
    this.grid.update(currentGrid =>
      currentGrid.map(row =>
        row.map(tile => {
          const isNear = Math.abs(tile.x - centerX) <= 1 && Math.abs(tile.y - centerY) <= 1;
          return isNear ? { ...tile, revealed: true } : tile;
        })
      )
    );
  }

  private updateTile(x: number, y: number, changes: Partial<DungeonTile>): void {
    this.grid.update(currentGrid =>
      currentGrid.map(row =>
        row.map(tile => (tile.x === x && tile.y === y ? { ...tile, ...changes } : tile))
      )
    );
  }
}
