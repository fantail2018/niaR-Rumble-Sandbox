import type { Hero } from "../types/Hero";

export class HeroGrowthSystem {
  private readonly heroes: Hero[];
  private readonly getPlayerLevel: () => number;
  private readonly updateHeroHealthBar: (hero: Hero) => void;
  private readonly refreshHeroInfo: () => void;
  private readonly showFloatingText: (
    x: number,
    y: number,
    message: string,
    color: string
  ) => void;

  constructor(
    heroes: Hero[],
    getPlayerLevel: () => number,
    updateHeroHealthBar: (hero: Hero) => void,
    refreshHeroInfo: () => void,
    showFloatingText: (
      x: number,
      y: number,
      message: string,
      color: string
    ) => void
  ) {
    this.heroes = heroes;
    this.getPlayerLevel = getPlayerLevel;
    this.updateHeroHealthBar = updateHeroHealthBar;
    this.refreshHeroInfo = refreshHeroInfo;
    this.showFloatingText = showFloatingText;
  }

  recalculateAllHeroStats() {
    for (const hero of this.heroes) {
      this.recalculateHeroStats(hero);
    }

    this.refreshHeroInfo();
  }

  private recalculateHeroStats(hero: Hero) {
    const oldMaxHp = hero.maxHp;
    const oldHpRatio = oldMaxHp > 0 ? hero.hp / oldMaxHp : 1;

    const playerLevelBonus = this.getPlayerLevel() - 1;
    const cardLevelBonus = hero.cardLevel - 1;

    const playerHpMultiplier =
      1 + playerLevelBonus * 0.02;

    const playerDamageMultiplier =
      1 + playerLevelBonus * 0.025;

    const playerHealMultiplier =
      1 + playerLevelBonus * 0.02;

    const cardHpMultiplier =
      1 + cardLevelBonus * 0.07;

    const cardDamageMultiplier =
      1 + cardLevelBonus * 0.09;

    const cardHealMultiplier =
      1 + cardLevelBonus * 0.08;

    hero.maxHp = Math.round(
      hero.baseMaxHp *
      playerHpMultiplier *
      cardHpMultiplier
    );

    hero.damage = Math.round(
      hero.baseDamage *
      playerDamageMultiplier *
      cardDamageMultiplier
    );

    hero.defense = Math.round(
      hero.baseDefense +
      playerLevelBonus * 0.25 +
      cardLevelBonus * 0.5
    );

    hero.healPower = Math.round(
      hero.baseHealPower *
      playerHealMultiplier *
      cardHealMultiplier
    );

    if (oldMaxHp > 0) {
      hero.hp = Math.min(
        hero.maxHp,
        Math.round(hero.maxHp * oldHpRatio)
      );
    } else {
      hero.hp = hero.maxHp;
    }

    this.updateHeroHealthBar(hero);
  }

  setHeroCardLevel(hero: Hero, newLevel: number) {
    hero.cardLevel = Math.max(1, Math.min(20, newLevel));

    this.recalculateHeroStats(hero);
    this.refreshHeroInfo();

    this.showFloatingText(
      hero.sprite.x,
      hero.sprite.y - 45,
      `${hero.name} Card Lv.${hero.cardLevel}`,
      "#d7c1ff"
    );
  }
}
