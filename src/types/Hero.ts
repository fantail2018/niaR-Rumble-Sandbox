import type { Enemy } from "./Enemy";

// 英雄目前的行動狀態
export type HeroState =
  | "FOLLOW"
  | "SEEK"
  | "ATTACK"
  | "RETURN"
  | "SUPPORT";

// 英雄職業
export type HeroRole =
  | "melee"
  | "ranged"
  | "healer"
  | "mage";

// 英雄基本資料
export interface HeroDefinition {
  name: string;
  emoji: string;
  role: HeroRole;

  damage: number;
  defense: number;
  hp: number;
  healPower: number;

  range: number;
  cooldown: number;
  speed: number;
}

// 遊戲中的英雄物件
export interface Hero {
  name: string;
  emoji: string;
  role: HeroRole;

  baseDamage: number;
  baseDefense: number;
  baseMaxHp: number;
  baseHealPower: number;

  damage: number;
  defense: number;
  maxHp: number;
  hp: number;
  healPower: number;

  cardLevel: number;
  cardCount: number;

  attackRange: number;
  attackCooldown: number;
  moveSpeed: number;

  sprite: Phaser.GameObjects.Text;
  hpBar: Phaser.GameObjects.Graphics;

  state: HeroState;
  target: Enemy | null;
  nextAttackAt: number;
  respawnAt: number;
  alive: boolean;
}