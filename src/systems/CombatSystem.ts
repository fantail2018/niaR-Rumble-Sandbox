import Phaser from "phaser";
import type { Hero } from "../types/Hero";
import type { Enemy } from "../types/Enemy";

export class CombatSystem {
  private readonly scene: Phaser.Scene;
  private readonly enemies: Enemy[];
  private readonly updateEnemyHealthBar: (enemy: Enemy) => void;
  private readonly showFloatingText: (
    x: number,
    y: number,
    message: string,
    color: string
  ) => void;
  private readonly grantPlayerExp: (amount: number) => void;
  private readonly grantKillTicket: (x: number, y: number) => void;

  constructor(
    scene: Phaser.Scene,
    enemies: Enemy[],
    updateEnemyHealthBar: (enemy: Enemy) => void,
    showFloatingText: (
      x: number,
      y: number,
      message: string,
      color: string
    ) => void,
    grantPlayerExp: (amount: number) => void,
    grantKillTicket: (x: number, y: number) => void
  ) {
    this.scene = scene;
    this.enemies = enemies;
    this.updateEnemyHealthBar = updateEnemyHealthBar;
    this.showFloatingText = showFloatingText;
    this.grantPlayerExp = grantPlayerExp;
    this.grantKillTicket = grantKillTicket;
  }

  attackEnemy(hero: Hero, enemy: Enemy) {
    if (!enemy.alive) return;

    if (hero.role === "melee") {
      this.showAttackEffect(hero, enemy);
      this.damageEnemy(enemy, hero.damage);
      return;
    }

    if (hero.role === "mage") {
      this.showMageEffect(enemy);

      for (const nearby of this.enemies) {
        if (!nearby.alive) continue;

        const distance = Phaser.Math.Distance.Between(
          enemy.x,
          enemy.y,
          nearby.x,
          nearby.y
        );

        if (nearby === enemy) {
          this.damageEnemy(nearby, hero.damage);
        } else if (distance <= 95) {
          this.damageEnemy(
            nearby,
            Math.round(hero.damage * 0.6)
          );
        }
      }

      return;
    }

    const projectile = this.scene.add.circle(
      hero.sprite.x,
      hero.sprite.y,
      5,
      0xffe58a
    );

    projectile.setDepth(900);

    this.scene.tweens.add({
      targets: projectile,
      x: enemy.x,
      y: enemy.y,
      duration: 230,
      onComplete: () => {
        projectile.destroy();

        if (enemy.alive) {
          this.damageEnemy(enemy, hero.damage);
        }
      }
    });
  }

  private showAttackEffect(hero: Hero, enemy: Enemy) {
    hero.sprite.setScale(1.25);

    this.scene.tweens.add({
      targets: hero.sprite,
      scale: 1,
      duration: 140
    });

    const flash = this.scene.add.circle(
      enemy.x,
      enemy.y,
      30,
      0xffffff,
      0.35
    );

    flash.setDepth(950);

    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 1.4,
      duration: 180,
      onComplete: () => flash.destroy()
    });
  }

  private showMageEffect(enemy: Enemy) {
    const effect = this.scene.add.circle(
      enemy.x,
      enemy.y,
      25,
      0x9c7bff,
      0.55
    );

    effect.setDepth(950);

    this.scene.tweens.add({
      targets: effect,
      scale: 3,
      alpha: 0,
      duration: 350,
      onComplete: () => effect.destroy()
    });
  }

  private damageEnemy(enemy: Enemy, damage: number) {
    if (!enemy.alive) return;

    enemy.hp = Math.max(0, enemy.hp - damage);

    this.updateEnemyHealthBar(enemy);

    this.showFloatingText(
      enemy.x,
      enemy.y - 35,
      `-${damage}`,
      "#fff2a6"
    );

    if (enemy.hp <= 0) {
      this.killEnemy(enemy);
    }
  }

  private killEnemy(enemy: Enemy) {
    if (!enemy.alive) return;

    enemy.alive = false;

    enemy.body.setFillStyle(0x777777, 0.5);
    enemy.label.setText("💀");

    // Keep the original reward order and values.
    this.grantPlayerExp(enemy.expReward);
    this.grantKillTicket(enemy.x, enemy.y);

    this.scene.tweens.add({
      targets: [
        enemy.body,
        enemy.label,
        enemy.hpBar
      ],
      alpha: 0,
      duration: 500,
      onComplete: () => {
        enemy.body.destroy();
        enemy.label.destroy();
        enemy.hpBar.destroy();
      }
    });
  }
}
