export interface Fighter {
  name: string;
  icon: string;
  hp: number;
  maxHp: number;
  attack: number;
  critChance: number;
}

export interface Player extends Fighter {
  level: number;
  xp: number;
  xpToNextLevel: number;
  gold: number;
}

export interface Enemy extends Fighter {
  xpReward: number;
  goldReward: number;
}

export type TileType = 'empty' | 'enemy' | 'chest' | 'trap' | 'exit';

export interface DungeonTile {
  x: number;
  y: number;
  type: TileType;
  revealed: boolean; // ¿Ya se quitó la niebla?
  visited: boolean;  // ¿Ya pisaste esta casilla?
}
