import Phaser from "phaser";
import type { Hero } from "../types/Hero";

export class CardSystem {
  private drawTickets = 10;
  private cardPanelOpen = false;
  private cardPanelObjects: Phaser.GameObjects.GameObject[] = [];
  private lastCardResult = "Welcome! Draw your first hero card.";

  private readonly scene: Phaser.Scene;
  private readonly heroes: Hero[];
  private readonly setHeroCardLevel: (hero: Hero, newLevel: number) => void;
  private readonly player: Phaser.GameObjects.Image;
  private readonly refreshHeroInfo: () => void;
  private readonly refreshStatus: () => void;
  private readonly showFloatingText: (
    x: number,
    y: number,
    message: string,
    color: string
  ) => void;

  constructor(
    scene: Phaser.Scene,
    heroes: Hero[],
    setHeroCardLevel: (hero: Hero, newLevel: number) => void,
    player: Phaser.GameObjects.Image,
    refreshHeroInfo: () => void,
    refreshStatus: () => void,
    showFloatingText: (
      x: number,
      y: number,
      message: string,
      color: string
    ) => void
  ) {
    this.scene = scene;
    this.heroes = heroes;
    this.setHeroCardLevel = setHeroCardLevel;
    this.player = player;
    this.refreshHeroInfo = refreshHeroInfo;
    this.refreshStatus = refreshStatus;
    this.showFloatingText = showFloatingText;
  }

  getDrawTickets(): number {
    return this.drawTickets;
  }

  grantKillTicket(x: number, y: number) {
    this.drawTickets += 1;

    this.showFloatingText(
      x,
      y - 60,
      "+1 DRAW TICKET",
      "#d7c1ff"
    );

    this.refreshStatus();

    if (this.cardPanelOpen) {
      this.refreshCardPanel();
    }
  }

  toggleCardPanel() {
    this.cardPanelOpen = !this.cardPanelOpen;

    if (this.cardPanelOpen) {
      this.refreshCardPanel();
    } else {
      this.destroyCardPanel();
    }
  }

  private cardsNeededForNextLevel(hero: Hero): number {
    return hero.cardLevel * 5;
  }

  private addHeroCard(hero: Hero, amount = 1) {
    hero.cardCount += amount;
    this.refreshHeroInfo();
  }

  private drawCards(amount: number) {
    if (this.drawTickets < amount) {
      this.lastCardResult = "Not enough draw tickets!";
      this.refreshCardPanel();
      return;
    }

    this.drawTickets -= amount;

    const results: Record<string, number> = {};

    for (let i = 0; i < amount; i++) {
      const hero = Phaser.Math.RND.pick(this.heroes);

      this.addHeroCard(hero);
      results[hero.name] = (results[hero.name] || 0) + 1;
    }

    const resultLines = Object.entries(results).map(
      ([name, count]) => `${name} x${count}`
    );

    this.lastCardResult =
      `You obtained ${amount} card(s):\n` +
      resultLines.join("  |  ");

    this.showFloatingText(
      this.player.x,
      this.player.y - 65,
      `-${amount} Ticket${amount > 1 ? "s" : ""}`,
      "#d7c1ff"
    );

    this.refreshStatus();
    this.refreshCardPanel();
  }

  private upgradeHeroCard(hero: Hero) {
    const required = this.cardsNeededForNextLevel(hero);

    if (hero.cardCount < required) {
      this.lastCardResult = `Not enough ${hero.name} cards!`;
      this.refreshCardPanel();
      return;
    }

    if (hero.cardLevel >= 20) {
      this.lastCardResult = `${hero.name} has reached maximum card level!`;
      this.refreshCardPanel();
      return;
    }

    hero.cardCount -= required;

    this.setHeroCardLevel(hero, hero.cardLevel + 1);

    this.lastCardResult =
      `${hero.name} upgraded to Card Lv.${hero.cardLevel}!`;

    this.refreshCardPanel();
  }

  private destroyCardPanel() {
    for (const object of this.cardPanelObjects) {
      object.destroy();
    }

    this.cardPanelObjects = [];
  }

  private addCardPanelObject<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.cardPanelObjects.push(object);
    return object;
  }

  private addCardPanelText(
    x: number,
    y: number,
    text: string,
    style: Phaser.Types.GameObjects.Text.TextStyle = {}
  ) {
    const object = this.scene.add.text(x, y, text, {
      fontSize: "14px",
      color: "#ffffff",
      stroke: "#263b2a",
      strokeThickness: 3,
      ...style
    });

    object.setScrollFactor(0);
    object.setDepth(1510);

    return this.addCardPanelObject(object);
  }

  private addCardPanelButton(
    x: number,
    y: number,
    text: string,
    callback: () => void,
    enabled = true
  ) {
    const button = this.scene.add.text(x, y, text, {
      fontSize: "13px",
      color: enabled ? "#ffffff" : "#aaaaaa",
      backgroundColor: enabled ? "#426b45" : "#555555",
      padding: {
        x: 9,
        y: 7
      },
      fontStyle: "bold"
    });

    button.setScrollFactor(0);
    button.setDepth(1520);

    if (enabled) {
      button.setInteractive({ useHandCursor: true });
      button.on("pointerdown", callback);
    }

    return this.addCardPanelObject(button);
  }

  private refreshCardPanel() {
    this.destroyCardPanel();

    if (!this.cardPanelOpen) return;

    const background = this.scene.add.rectangle(
      480,
      280,
      590,
      390,
      0x263d2c,
      0.97
    );

    background.setStrokeStyle(3, 0xc6d99c);
    background.setScrollFactor(0);
    background.setDepth(1500);

    this.addCardPanelObject(background);

    this.addCardPanelText(
      215,
      100,
      "HERO CARD COLLECTION",
      {
        fontSize: "21px",
        fontStyle: "bold",
        color: "#fff1b0"
      }
    );

    this.addCardPanelButton(
      715,
      98,
      "CLOSE  X",
      () => {
        this.cardPanelOpen = false;
        this.destroyCardPanel();
      }
    );

    this.addCardPanelText(
      215,
      142,
      `Draw Tickets: ${this.drawTickets}`,
      {
        fontSize: "16px",
        color: "#a9e7ff",
        fontStyle: "bold"
      }
    );

    this.addCardPanelButton(
      440,
      133,
      "DRAW x1",
      () => this.drawCards(1),
      this.drawTickets >= 1
    );

    this.addCardPanelButton(
      545,
      133,
      "DRAW x10",
      () => this.drawCards(10),
      this.drawTickets >= 10
    );

    this.addCardPanelText(
      215,
      178,
      this.lastCardResult,
      {
        fontSize: "12px",
        color: "#ffe9a3",
        wordWrap: { width: 510 }
      }
    );

    this.heroes.forEach((hero, index) => {
      const y = 225 + index * 43;

      const required = this.cardsNeededForNextLevel(hero);
      const canUpgrade =
        hero.cardCount >= required && hero.cardLevel < 20;

      this.addCardPanelText(
        215,
        y,
        `${hero.emoji} ${hero.name}`,
        {
          fontSize: "14px",
          fontStyle: "bold"
        }
      );

      this.addCardPanelText(
        360,
        y,
        `Lv.${hero.cardLevel}`,
        {
          color: "#fff0a8"
        }
      );

      this.addCardPanelText(
        425,
        y,
        `Cards: ${hero.cardCount}/${required}`,
        {
          color: canUpgrade ? "#9dffad" : "#ffffff"
        }
      );

      this.addCardPanelButton(
        650,
        y - 5,
        "UPGRADE",
        () => this.upgradeHeroCard(hero),
        canUpgrade
      );
    });

    this.addCardPanelText(
      215,
      447,
      "Duplicate cards are consumed when upgrading.",
      {
        fontSize: "11px",
        color: "#cbd8c5"
      }
    );
  }
}
