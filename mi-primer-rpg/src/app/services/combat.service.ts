import { Injectable, signal, computed } from '@angular/core';
import { Player, Enemy, Fighter } from '../models/rpg.models';

// Lista de enemigos base que irán apareciendo
const ENEMY_ROSTER: Omit<Enemy, 'hp'>[] = [
  { name: 'Slime Ácido', icon: '👾', maxHp: 60, attack: 9, critChance: 0.10, xpReward: 35, goldReward: 15 },
  { name: 'Goblin Saqueador', icon: '👺', maxHp: 85, attack: 13, critChance: 0.15, xpReward: 55, goldReward: 25 },
  { name: 'Esqueleto Guerrero', icon: '💀', maxHp: 115, attack: 17, critChance: 0.20, xpReward: 85, goldReward: 40 },
  { name: 'Caballero Oscuro', icon: '🥷', maxHp: 160, attack: 22, critChance: 0.25, xpReward: 130, goldReward: 70 },
  { name: 'Dragón de las Sombras', icon: '🐉', maxHp: 240, attack: 30, critChance: 0.30, xpReward: 300, goldReward: 150 }
];

@Injectable({
  providedIn: 'root'
})
export class CombatService {
  readonly potionCost = 20;

  // Estado del Héroe con Nivel, XP y Oro
  readonly player = signal<Player>(this.createInitialPlayer());

  // Enemigo actual
  readonly enemy = signal<Enemy>(this.spawnEnemy(0));

  // Contador de enemigos derrotados (para ir subiendo la dificultad)
  readonly enemiesDefeated = signal<number>(0);

  readonly potions = signal<number>(2);
  readonly logs = signal<string[]>(['¡Tu aventura comienza! Un Slime Ácido aparece.']);

  // Signals computados
  readonly isPlayerDead = computed(() => this.player().hp <= 0);
  readonly isEnemyDead = computed(() => this.enemy().hp <= 0);
  readonly isCombatOver = computed(() => this.isPlayerDead() || this.isEnemyDead());

  readonly playerHpPercent = computed(() => (this.player().hp / this.player().maxHp) * 100);
  readonly enemyHpPercent = computed(() => (this.enemy().hp / this.enemy().maxHp) * 100);
  readonly xpPercent = computed(() => (this.player().xp / this.player().xpToNextLevel) * 100);

  // Acción 1: Atacar
  attack(): void {
    if (this.isCombatOver()) return;

    const { damage, isCrit } = this.calculateDamage(this.player());
    this.enemy.update(e => ({ ...e, hp: Math.max(0, e.hp - damage) }));

    const critText = isCrit ? ' ¡GOLPE CRÍTICO! 💥' : '';
    this.addLog(`⚔️ Atacas a ${this.enemy().name} por ${damage}.${critText}`);

    if (this.enemy().hp === 0) {
      this.handleVictory();
      return;
    }

    this.enemyTurn();
  }

  // Acción 2: Usar Poción
  usePotion(): void {
    if (this.isCombatOver() || this.potions() <= 0) return;
    if (this.player().hp === this.player().maxHp) {
      this.addLog('⚠️ Ya tienes la vida al máximo.');
      return;
    }

    this.potions.update(p => p - 1);
    const healAmount = Math.round(this.player().maxHp * 0.4); // Cura el 40% de tu vida máxima

    this.player.update(p => ({
      ...p,
      hp: Math.min(p.maxHp, p.hp + healAmount)
    }));

    this.addLog(`🧪 Bebes una poción y recuperas ${healAmount} HP.`);
    this.enemyTurn();
  }

  // Acción 3: Comprar Poción con Oro
  buyPotion(): void {
    if (this.player().gold < this.potionCost) return;

    this.player.update(p => ({ ...p, gold: p.gold - this.potionCost }));
    this.potions.update(p => p + 1);
    this.addLog(`💰 Compras 1 poción por ${this.potionCost} de oro.`);
  }

  // Acción 4: Avanzar al siguiente combate tras ganar
  nextEncounter(): void {
    if (!this.isEnemyDead()) return;

    const nextEnemy = this.spawnEnemy(this.enemiesDefeated());
    this.enemy.set(nextEnemy);
    this.addLog(`👣 Avanzas en la mazmorra... ¡Aparece un ${nextEnemy.name}!`);
  }

  // Reiniciar partida completa
  resetGame(): void {
    this.player.set(this.createInitialPlayer());
    this.enemiesDefeated.set(0);
    this.enemy.set(this.spawnEnemy(0));
    this.potions.set(2);
    this.logs.set(['🔄 Nueva partida iniciada. ¡Un Slime Ácido aparece!']);
  }

  // --- Métodos llamados por DungeonService ---

  startEncounter(floor: number): void {
    // El enemigo escala según el piso de la mazmorra
    const stage = Math.max(0, floor - 1 + Math.floor(Math.random() * 2));
    const newEnemy = this.spawnEnemy(stage);
    this.enemy.set(newEnemy);
    this.addLog(`⚔️ ¡Emboscada! Aparece un ${newEnemy.name}.`);
  }

  addGold(amount: number): void {
    this.player.update(p => ({ ...p, gold: p.gold + amount }));
    this.addLog(`🎁 ¡Abriste un cofre y encontraste ${amount} de oro!`);
  }

  takeTrapDamage(amount: number): void {
    this.player.update(p => ({ ...p, hp: Math.max(0, p.hp - amount) }));
    this.addLog(`💥 ¡Pisaste una trampa de pinchos! Pierdes ${amount} HP.`);
    if (this.player().hp === 0) {
      this.addLog('💀 Moriste en una trampa...');
    }
  }

  logMessage(msg: string): void {
    this.addLog(msg);
  }

  // --- Lógica privada ---

  private handleVictory(): void {
    const defeated = this.enemy();
    this.enemiesDefeated.update(count => count + 1);

    this.addLog(`🎉 ¡Venciste a ${defeated.name}! (+${defeated.xpReward} XP, +${defeated.goldReward} Oro)`);

    // Sumar oro y XP
    this.player.update(p => ({
      ...p,
      gold: p.gold + defeated.goldReward,
      xp: p.xp + defeated.xpReward
    }));

    this.checkLevelUp();
  }

  private checkLevelUp(): void {
    const p = this.player();
    if (p.xp >= p.xpToNextLevel) {
      const remainingXp = p.xp - p.xpToNextLevel;
      const newLevel = p.level + 1;
      const newMaxHp = p.maxHp + 20;
      const newAttack = p.attack + 4;

      this.player.set({
        ...p,
        level: newLevel,
        xp: remainingXp,
        xpToNextLevel: Math.round(p.xpToNextLevel * 1.4),
        maxHp: newMaxHp,
        hp: newMaxHp, // Al subir de nivel se restaura toda la vida
        attack: newAttack
      });

      this.addLog(`🌟 ¡SUBISTE AL NIVEL ${newLevel}! (+20 HP Máx, +4 Ataque, Vida restaurada)`);
    }
  }

  private enemyTurn(): void {
    const { damage, isCrit } = this.calculateDamage(this.enemy());
    this.player.update(p => ({ ...p, hp: Math.max(0, p.hp - damage) }));

    const critText = isCrit ? ' ¡CRÍTICO!' : '';
    this.addLog(`💥 ${this.enemy().name} te golpea por ${damage}.${critText}`);

    if (this.player().hp === 0) {
      this.addLog(`💀 Has caído tras derrotar a ${this.enemiesDefeated()} enemigos...`);
    }
  }

  private calculateDamage(attacker: Fighter): { damage: number; isCrit: boolean } {
    const variance = 0.85 + Math.random() * 0.3;
    let damage = Math.round(attacker.attack * variance);
    const isCrit = Math.random() < attacker.critChance;
    if (isCrit) damage = Math.round(damage * 1.5);
    return { damage, isCrit };
  }

  private spawnEnemy(stage: number): Enemy {
    // Toma un enemigo de la lista; si ya pasaste todos, repite el dragón más fuerte
    const index = Math.min(stage, ENEMY_ROSTER.length - 1);
    const template = ENEMY_ROSTER[index];
    const scale = stage >= ENEMY_ROSTER.length ? 1 + (stage - ENEMY_ROSTER.length + 1) * 0.25 : 1;

    return {
      ...template,
      maxHp: Math.round(template.maxHp * scale),
      hp: Math.round(template.maxHp * scale),
      attack: Math.round(template.attack * scale),
      xpReward: Math.round(template.xpReward * scale),
      goldReward: Math.round(template.goldReward * scale)
    };
  }

  private createInitialPlayer(): Player {
    return {
      name: 'Aventurero',
      icon: '🛡️',
      level: 1,
      xp: 0,
      xpToNextLevel: 50,
      gold: 10,
      hp: 100,
      maxHp: 100,
      attack: 15,
      critChance: 0.25
    };
  }

  private addLog(message: string): void {
    this.logs.update(current => [message, ...current]);
  }
}
