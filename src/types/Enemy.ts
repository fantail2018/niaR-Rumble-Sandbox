import type Phaser from "phaser";

// 敵人基本生成資料
export interface EnemySpawnData {
  x: number;
  y: number;
  hp: number;
  expReward: number;
}

// 遊戲中的敵人物件
export interface Enemy {
  x: number;
  y: number;

  hp: number;
  maxHp: number;

  expReward: number;
  alive: boolean;

  body: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  hpBar: Phaser.GameObjects.Graphics;

  nextAttackAt: number;
}