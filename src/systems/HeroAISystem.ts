import Phaser from "phaser";
import type { Hero } from "../types/Hero";
import type { Enemy } from "../types/Enemy";

export class HeroAISystem {
  private scene: Phaser.Scene;
  private heroes: Hero[];
  private enemies: Enemy[];
  private player: Phaser.GameObjects.Image;
  private getLastDirection: () => Phaser.Math.Vector2;
  private updateHeroHealthBar: (hero: Hero) => void;
  private showFloatingText: (
    x: number,
    y: number,
    message: string,
    color: string
  ) => void;
  private attackEnemy: (hero: Hero, enemy: Enemy) => void;

  constructor(
    scene: Phaser.Scene,
    heroes: Hero[],
    enemies: Enemy[],
    player: Phaser.GameObjects.Image,
    getLastDirection: () => Phaser.Math.Vector2,
    updateHeroHealthBar: (hero: Hero) => void,
    showFloatingText: (
      x: number,
      y: number,
      message: string,
      color: string
    ) => void,
    attackEnemy: (hero: Hero, enemy: Enemy) => void
  ) {
    this.scene = scene;
    this.heroes = heroes;
    this.enemies = enemies;
    this.player = player;
    this.getLastDirection = getLastDirection;
    this.updateHeroHealthBar = updateHeroHealthBar;
    this.showFloatingText = showFloatingText;
    this.attackEnemy = attackEnemy;
  }

  update(dt: number) {
    this.heroes.forEach((hero, index) => {
      if (!hero.alive) {
        if (this.scene.time.now >= hero.respawnAt) {
          this.reviveHero(hero, index);
        }

        return;
      }

      if (hero.role === "healer") {
        this.updateHealer(hero, index, dt);
        return;
      }

      const target = this.findTarget(hero);

      if (target) {
        hero.target = target;

        const distance = Phaser.Math.Distance.Between(
          hero.sprite.x,
          hero.sprite.y,
          target.x,
          target.y
        );

        if (distance > hero.attackRange) {
          hero.state = "SEEK";

          this.moveTowards(
            hero.sprite,
            target.x,
            target.y,
            hero.moveSpeed,
            dt
          );
        } else {
          hero.state = "ATTACK";

          if (this.scene.time.now >= hero.nextAttackAt) {
            this.attackEnemy(hero, target);

            hero.nextAttackAt =
              this.scene.time.now + hero.attackCooldown;
          }
        }
      } else {
        hero.target = null;
        this.returnToFormation(hero, index, dt);
      }

      hero.sprite.setDepth(hero.sprite.y + 10);
      this.updateHeroHealthBar(hero);
    });
  }

  private updateHealer(hero: Hero, index: number, dt: number) {
    const injured = this.findMostInjuredHero(hero);

    if (injured) {
      const distance = Phaser.Math.Distance.Between(
        hero.sprite.x,
        hero.sprite.y,
        injured.sprite.x,
        injured.sprite.y
      );

      if (distance > 75) {
        hero.state = "SUPPORT";

        this.moveTowards(
          hero.sprite,
          injured.sprite.x,
          injured.sprite.y,
          hero.moveSpeed,
          dt
        );
      } else {
        hero.state = "SUPPORT";

        if (this.scene.time.now >= hero.nextAttackAt) {
          this.healHero(hero, injured);

          hero.nextAttackAt =
            this.scene.time.now + hero.attackCooldown;
        }
      }
    } else {
      this.returnToFormation(hero, index, dt);
    }

    hero.sprite.setDepth(hero.sprite.y + 10);
    this.updateHeroHealthBar(hero);
  }

  private findMostInjuredHero(healer: Hero): Hero | null {
    let selected: Hero | null = null;
    let lowestRatio = 0.85;

    for (const hero of this.heroes) {
      if (!hero.alive || hero === healer) continue;

      const distance = Phaser.Math.Distance.Between(
        healer.sprite.x,
        healer.sprite.y,
        hero.sprite.x,
        hero.sprite.y
      );

      if (distance > 240) continue;

      const ratio = hero.hp / hero.maxHp;

      if (ratio < lowestRatio) {
        lowestRatio = ratio;
        selected = hero;
      }
    }

    return selected;
  }

  private healHero(healer: Hero, target: Hero) {
    const amount = healer.healPower;

    target.hp = Math.min(
      target.maxHp,
      target.hp + amount
    );

    this.updateHeroHealthBar(target);

    this.showFloatingText(
      target.sprite.x,
      target.sprite.y - 35,
      `+${amount}`,
      "#8aff9a"
    );

    healer.sprite.setScale(1.15);

    this.scene.tweens.add({
      targets: healer.sprite,
      scale: 1,
      duration: 180
    });
  }

  private returnToFormation(
    hero: Hero,
    index: number,
    dt: number
  ) {
    hero.target = null;
    hero.state = "RETURN";

    const formation = this.getFormationPosition(index);

    const distance = Phaser.Math.Distance.Between(
      hero.sprite.x,
      hero.sprite.y,
      formation.x,
      formation.y
    );

    if (distance > 8) {
      this.moveTowards(
        hero.sprite,
        formation.x,
        formation.y,
        hero.moveSpeed,
        dt
      );
    } else {
      hero.state = "FOLLOW";
    }
  }

  private findTarget(hero: Hero): Enemy | null {
    let nearest: Enemy | null = null;
    let nearestDistance = 340;

    if (hero.target && hero.target.alive) {
      const distance = Phaser.Math.Distance.Between(
        hero.sprite.x,
        hero.sprite.y,
        hero.target.x,
        hero.target.y
      );

      if (distance <= 340) {
        return hero.target;
      }
    }

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;

      const distance = Phaser.Math.Distance.Between(
        hero.sprite.x,
        hero.sprite.y,
        enemy.x,
        enemy.y
      );

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = enemy;
      }
    }

    return nearest;
  }

  private getFormationPosition(index: number) {
    const lastDirection = this.getLastDirection();

    const perpendicular = new Phaser.Math.Vector2(
      -lastDirection.y,
      lastDirection.x
    );

    const rowOffset = (index - 2) * 38;

    const behind = new Phaser.Math.Vector2(
      -lastDirection.x * 75,
      -lastDirection.y * 75
    );

    return {
      x: this.player.x + behind.x +
        perpendicular.x * rowOffset,

      y: this.player.y + behind.y +
        perpendicular.y * rowOffset
    };
  }

  private moveTowards(
    sprite: Phaser.GameObjects.Text,
    targetX: number,
    targetY: number,
    speed: number,
    dt: number
  ) {
    const distance = Phaser.Math.Distance.Between(
      sprite.x,
      sprite.y,
      targetX,
      targetY
    );

    if (distance <= 1) return;

    const step = Math.min(speed * dt, distance);

    sprite.x += ((targetX - sprite.x) / distance) * step;
    sprite.y += ((targetY - sprite.y) / distance) * step;
  }

  private reviveHero(hero: Hero, index: number) {
    hero.alive = true;
    hero.hp = hero.maxHp;
    hero.target = null;
    hero.state = "RETURN";
    hero.nextAttackAt = this.scene.time.now + 1000;

    const formation = this.getFormationPosition(index);

    hero.sprite.setPosition(
      formation.x,
      formation.y
    );

    hero.sprite.setText(hero.emoji);
    hero.sprite.setVisible(true);
    hero.sprite.clearTint();

    this.updateHeroHealthBar(hero);

    this.showFloatingText(
      hero.sprite.x,
      hero.sprite.y - 35,
      `${hero.name} revived!`,
      "#8aff9a"
    );
  }
}
