import Phaser from "phaser";
import type { Hero } from "../types/Hero";
import type { Enemy } from "../types/Enemy";

export class EnemyAISystem {
  private scene: Phaser.Scene;
  private heroes: Hero[];
  private enemies: Enemy[];
  private updateEnemyHealthBar: (enemy: Enemy) => void;
  private updateHeroHealthBar: (hero: Hero) => void;
  private showFloatingText: (
    x: number,
    y: number,
    message: string,
    color: string
  ) => void;

  constructor(
    scene: Phaser.Scene,
    heroes: Hero[],
    enemies: Enemy[],
    updateEnemyHealthBar: (enemy: Enemy) => void,
    updateHeroHealthBar: (hero: Hero) => void,
    showFloatingText: (
      x: number,
      y: number,
      message: string,
      color: string
    ) => void
  ) {
    this.scene = scene;
    this.heroes = heroes;
    this.enemies = enemies;
    this.updateEnemyHealthBar = updateEnemyHealthBar;
    this.updateHeroHealthBar = updateHeroHealthBar;
    this.showFloatingText = showFloatingText;
  }

  update(dt: number) {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;

      const target = this.findEnemyTarget(enemy);

      if (!target) continue;

      const distance = Phaser.Math.Distance.Between(
        enemy.x,
        enemy.y,
        target.sprite.x,
        target.sprite.y
      );

      if (distance > 55) {
        const step = Math.min(55 * dt, distance - 55);

        enemy.x += (
          (target.sprite.x - enemy.x) / distance
        ) * step;

        enemy.y += (
          (target.sprite.y - enemy.y) / distance
        ) * step;
      } else if (this.scene.time.now >= enemy.nextAttackAt) {
        this.attackHero(target);

        enemy.nextAttackAt = this.scene.time.now + 1400;
      }

      enemy.body.setPosition(enemy.x, enemy.y);
      enemy.label.setPosition(enemy.x, enemy.y - 2);

      enemy.body.setDepth(enemy.y);
      enemy.label.setDepth(enemy.y + 1);
      enemy.hpBar.setDepth(enemy.y + 2);

      this.updateEnemyHealthBar(enemy);
    }
  }

  private findEnemyTarget(enemy: Enemy): Hero | null {
    const aliveHeroes = this.heroes.filter(
      hero => hero.alive
    );

    if (aliveHeroes.length === 0) return null;

    const shield = aliveHeroes.find(
      hero => hero.name === "Shield"
    );

    if (shield) {
      const shieldDistance = Phaser.Math.Distance.Between(
        enemy.x,
        enemy.y,
        shield.sprite.x,
        shield.sprite.y
      );

      if (shieldDistance <= 260) {
        return shield;
      }
    }

    let nearest: Hero | null = null;
    let nearestDistance = Infinity;

    for (const hero of aliveHeroes) {
      const distance = Phaser.Math.Distance.Between(
        enemy.x,
        enemy.y,
        hero.sprite.x,
        hero.sprite.y
      );

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = hero;
      }
    }

    return nearest;
  }

  private attackHero(hero: Hero) {
    if (!hero.alive) return;

    const rawDamage = 16;

    const actualDamage = Math.max(
      1,
      rawDamage - hero.defense
    );

    hero.hp = Math.max(
      0,
      hero.hp - actualDamage
    );

    this.updateHeroHealthBar(hero);

    this.showFloatingText(
      hero.sprite.x,
      hero.sprite.y - 35,
      `-${actualDamage}`,
      "#ff9b86"
    );

    hero.sprite.setTint(0xff7777);

    this.scene.time.delayedCall(150, () => {
      if (hero.alive) {
        hero.sprite.clearTint();
      }
    });

    if (hero.hp <= 0) {
      this.knockOutHero(hero);
    }
  }

  private knockOutHero(hero: Hero) {
    hero.alive = false;
    hero.target = null;
    hero.respawnAt = this.scene.time.now + 5000;

    hero.sprite.setText("💤");
    hero.sprite.setScale(1);
    hero.hpBar.clear();

    this.showFloatingText(
      hero.sprite.x,
      hero.sprite.y - 45,
      `${hero.name} down!`,
      "#ffaaaa"
    );
  }

}
