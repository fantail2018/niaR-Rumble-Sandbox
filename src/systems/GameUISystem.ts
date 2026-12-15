import Phaser from "phaser";
import type { Hero } from "../types/Hero";
import type { Enemy } from "../types/Enemy";

export interface GameUIElements {
  playerLevelText: Phaser.GameObjects.Text;
  playerExpText: Phaser.GameObjects.Text;
  playerExpBar: Phaser.GameObjects.Graphics;
  levelUpText: Phaser.GameObjects.Text;
}

/**
 * 負責遊戲 HUD、英雄資訊、狀態文字、血條、勝利提示與浮動文字。
 * 不處理戰鬥、經驗值計算、抽卡或英雄 AI。
 */
export class GameUISystem {
  private readonly scene: Phaser.Scene;
  private readonly heroes: Hero[];
  private readonly enemies: Enemy[];

  private statusText!: Phaser.GameObjects.Text;
  private victoryText!: Phaser.GameObjects.Text;
  private heroInfoText!: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    heroes: Hero[],
    enemies: Enemy[]
  ) {
    this.scene = scene;
    this.heroes = heroes;
    this.enemies = enemies;
  }

  create(onToggleCards: () => void): GameUIElements {
    this.scene.add.text(
      18,
      16,
      "niaR Rumble Lab  |  v0.7",
      {
        fontSize: "19px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#30452c",
        strokeThickness: 4
      }
    )
      .setScrollFactor(0)
      .setDepth(1000);

    this.scene.add.text(
      18,
      44,
      "WASD / Arrow Keys : Move",
      {
        fontSize: "13px",
        color: "#ffffff",
        stroke: "#30452c",
        strokeThickness: 3
      }
    )
      .setScrollFactor(0)
      .setDepth(1000);

    const playerLevelText = this.scene.add.text(
      18,
      65,
      "",
      {
        fontSize: "15px",
        color: "#fff4b0",
        fontStyle: "bold",
        stroke: "#30452c",
        strokeThickness: 3
      }
    )
      .setScrollFactor(0)
      .setDepth(1000);

    const playerExpText = this.scene.add.text(
      18,
      101,
      "",
      {
        fontSize: "12px",
        color: "#ffffff",
        stroke: "#30452c",
        strokeThickness: 3
      }
    )
      .setScrollFactor(0)
      .setDepth(1000);

    const playerExpBar = this.scene.add.graphics()
      .setScrollFactor(0)
      .setDepth(1000);

    this.statusText = this.scene.add.text(
      18,
      125,
      "",
      {
        fontSize: "13px",
        color: "#ffffff",
        stroke: "#30452c",
        strokeThickness: 3
      }
    )
      .setScrollFactor(0)
      .setDepth(1000);

    this.heroInfoText = this.scene.add.text(
      590,
      16,
      "",
      {
        fontSize: "12px",
        color: "#ffffff",
        lineSpacing: 5,
        stroke: "#30452c",
        strokeThickness: 3
      }
    )
      .setScrollFactor(0)
      .setDepth(1000);

    const cardToggleText = this.scene.add.text(
      760,
      135,
      "HERO CARDS [C]",
      {
        fontSize: "13px",
        color: "#ffffff",
        backgroundColor: "#426b45",
        padding: { x: 9, y: 7 },
        fontStyle: "bold"
      }
    )
      .setScrollFactor(0)
      .setDepth(1100)
      .setInteractive({ useHandCursor: true });

    cardToggleText.on("pointerdown", onToggleCards);

    const levelUpText = this.scene.add.text(
      480,
      160,
      "",
      {
        fontSize: "34px",
        color: "#fff3a6",
        fontStyle: "bold",
        align: "center",
        stroke: "#354d2e",
        strokeThickness: 6
      }
    );

    levelUpText.setOrigin(0.5);
    levelUpText.setScrollFactor(0);
    levelUpText.setDepth(1200);
    levelUpText.setVisible(false);

    this.victoryText = this.scene.add.text(
      480,
      220,
      "🎉 AREA CLEARED!",
      {
        fontSize: "34px",
        color: "#fff3a6",
        fontStyle: "bold",
        stroke: "#354d2e",
        strokeThickness: 6
      }
    );

    this.victoryText.setOrigin(0.5);
    this.victoryText.setScrollFactor(0);
    this.victoryText.setDepth(1100);
    this.victoryText.setVisible(false);

    return {
      playerLevelText,
      playerExpText,
      playerExpBar,
      levelUpText
    };
  }

  refreshHeroInfo(): void {
    if (!this.heroInfoText) return;

    const lines = this.heroes.map(hero =>
      `${hero.emoji} ${hero.name} Lv.${hero.cardLevel}  (${hero.cardCount} cards)`
    );

    this.heroInfoText.setText(
      "HERO CARD LEVELS\n" + lines.join("\n")
    );
  }

  refreshStatus(drawTickets: number): void {
    if (!this.statusText) return;

    const remaining = this.enemies.filter(enemy => enemy.alive).length;
    const aliveHeroes = this.heroes.filter(hero => hero.alive).length;

    this.statusText.setText(
      `Enemies: ${remaining}   Heroes alive: ${aliveHeroes}/5   Tickets: ${drawTickets}`
    );
  }

  updateVictory(remainingEnemies: number): void {
    if (remainingEnemies === 0) {
      this.victoryText.setVisible(true);
    }
  }

  updateEnemyHealthBar(enemy: Enemy): void {
    const width = 48;
    const height = 6;
    const x = enemy.x - width / 2;
    const y = enemy.y - 39;

    enemy.hpBar.clear();
    enemy.hpBar.fillStyle(0x342d2a);
    enemy.hpBar.fillRoundedRect(x - 1, y - 1, width + 2, height + 2, 3);

    const ratio = enemy.hp / enemy.maxHp;
    enemy.hpBar.fillStyle(
      ratio > 0.5 ? 0x67d36a :
      ratio > 0.25 ? 0xe8c94b :
      0xe65c4e
    );
    enemy.hpBar.fillRoundedRect(x, y, width * ratio, height, 2);
  }

  updateHeroHealthBar(hero: Hero): void {
    const width = 32;
    const height = 4;
    const x = hero.sprite.x - width / 2;
    const y = hero.sprite.y - 24;

    hero.hpBar.clear();
    if (!hero.alive) return;

    hero.hpBar.fillStyle(0x342d2a);
    hero.hpBar.fillRoundedRect(x - 1, y - 1, width + 2, height + 2, 2);

    const ratio = hero.hp / hero.maxHp;
    hero.hpBar.fillStyle(
      ratio > 0.5 ? 0x67d36a :
      ratio > 0.25 ? 0xe8c94b :
      0xe65c4e
    );
    hero.hpBar.fillRoundedRect(x, y, width * ratio, height, 2);
    hero.hpBar.setDepth(hero.sprite.y + 11);
  }

  showFloatingText(
    x: number,
    y: number,
    message: string,
    color: string
  ): void {
    const text = this.scene.add.text(
      x + Phaser.Math.Between(-8, 8),
      y,
      message,
      {
        fontSize: "16px",
        color,
        fontStyle: "bold",
        stroke: "#49332c",
        strokeThickness: 4
      }
    );

    text.setOrigin(0.5);
    text.setDepth(1000);

    this.scene.tweens.add({
      targets: text,
      y: y - 35,
      alpha: 0,
      duration: 650,
      onComplete: () => text.destroy()
    });
  }
}
