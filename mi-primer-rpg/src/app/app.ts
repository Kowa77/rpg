import { Component, inject } from '@angular/core';
import { CombatService } from './services/combat.service';
import { DungeonService } from './services/dungeon.service';
import { DungeonTile } from './models/rpg.models';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly combat = inject(CombatService);
  readonly dungeon = inject(DungeonService);

  getTileIcon(tile: DungeonTile): string {
    const pos = this.dungeon.playerPos();
    if (pos.x === tile.x && pos.y === tile.y) return '🛡️'; // Aquí estás tú
    if (!tile.revealed) return '❓'; // Niebla de guerra

    // Si ya la visitaste y no es la salida, se ve vacía
    if (tile.visited && tile.type !== 'exit') return '·';

    switch (tile.type) {
      case 'enemy': return '👾';
      case 'chest': return '🎁';
      case 'trap':  return '⚠️';
      case 'exit':  return '🚪';
      default:      return '·';
    }
  }
}
