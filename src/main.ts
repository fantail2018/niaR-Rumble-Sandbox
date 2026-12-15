import Phaser from "phaser";

type HeroState = "FOLLOW" | "SEEK" | "ATTACK" | "RETURN" | "SUPPORT";
type HeroRole = "melee" | "ranged" | "healer" | "mage";

interface Enemy {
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

interface Hero {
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

class ForestScene extends Phaser.Scene {
 private readonly worldWidth = 1400;
 private readonly worldHeight = 900;

 private player!: Phaser.GameObjects.Image;
 private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
 private keys!: Record<string, Phaser.Input.Keyboard.Key>;
 private cardKey!: Phaser.Input.Keyboard.Key;

 private heroes: Hero[] = [];
 private enemies: Enemy[] = [];

 // Player progression
 private playerLevel = 1;
 private playerExp = 0;
 private playerExpToNext = 100;

 // Card system
 private drawTickets = 10;
 private cardPanelOpen = false;
 private cardPanelObjects: Phaser.GameObjects.GameObject[] = [];
 private lastCardResult = "Welcome! Draw your first hero card.";

 private lastDirection = new Phaser.Math.Vector2(0, 1);

 // UI
 private statusText!: Phaser.GameObjects.Text;
 private victoryText!: Phaser.GameObjects.Text;
 private playerLevelText!: Phaser.GameObjects.Text;
 private playerExpText!: Phaser.GameObjects.Text;
 private playerExpBar!: Phaser.GameObjects.Graphics;
 private levelUpText!: Phaser.GameObjects.Text;
 private heroInfoText!: Phaser.GameObjects.Text;
 private cardToggleText!: Phaser.GameObjects.Text;

 constructor() {
   super("ForestScene");
 }

 create() {
   this.createWorld();
   this.createPlayer();
   this.createHeroes();
   this.createEnemies();
   this.createUI();

   this.cursors = this.input.keyboard!.createCursorKeys();

   this.keys = this.input.keyboard!.addKeys({
     W: Phaser.Input.Keyboard.KeyCodes.W,
     A: Phaser.Input.Keyboard.KeyCodes.A,
     S: Phaser.Input.Keyboard.KeyCodes.S,
     D: Phaser.Input.Keyboard.KeyCodes.D
   }) as Record<string, Phaser.Input.Keyboard.Key>;

   this.cardKey = this.input.keyboard!.addKey(
     Phaser.Input.Keyboard.KeyCodes.C
   );

   this.cameras.main.setBounds(
     0,
     0,
     this.worldWidth,
     this.worldHeight
   );

   this.cameras.main.startFollow(
     this.player,
     true,
     0.08,
     0.08
   );

   this.refreshPlayerUI();
   this.refreshHeroInfo();
   this.refreshStatus();
 }

 // ==========================================
 // WORLD
 // ==========================================

 private createWorld() {
   this.add.rectangle(
     0,
     0,
     this.worldWidth,
     this.worldHeight,
     0x789b68
   ).setOrigin(0);

   const grass = this.add.graphics();

   for (let i = 0; i < 420; i++) {
     const x = Phaser.Math.Between(10, this.worldWidth - 10);
     const y = Phaser.Math.Between(10, this.worldHeight - 10);

     grass.fillStyle(
       Phaser.Math.RND.pick([
         0x91ae78,
         0x83a66e,
         0x6f9563,
         0xa2b982
       ]),
       0.65
     );

     grass.fillCircle(
       x,
       y,
       Phaser.Math.Between(1, 3)
     );
   }

   const treePositions = [
     [140, 150], [360, 120], [590, 180],
     [850, 130], [1120, 170], [1280, 350],
     [180, 470], [400, 720], [850, 760],
     [1190, 700]
   ];

   for (const [x, y] of treePositions) {
     this.createTree(x, y);
   }
 }

 private createTree(x: number, y: number) {
   const tree = this.add.container(x, y);

   const shadow = this.add.ellipse(
     5, 19, 65, 25, 0x344b34, 0.25
   );

   const trunk = this.add.rectangle(
     0, 13, 17, 34, 0x79583c
   );

   const leavesBack = this.add.circle(
     0, -13, 34, 0x527d4d
   );

   const leaves = this.add.circle(
     -8, -21, 26, 0x71995b
   );

   const highlight = this.add.circle(
     8, -29, 13, 0x91ae70
   );

   tree.add([
     shadow,
     trunk,
     leavesBack,
     leaves,
     highlight
   ]);

   tree.setDepth(y);
 }

 // ==========================================
 // PLAYER
 // ==========================================

 private createPlayer() {
   const graphics = this.make.graphics({ x: 0, y: 0 });

   graphics.fillStyle(0x314e79);
   graphics.fillRoundedRect(5, 14, 22, 23, 7);

   graphics.fillStyle(0xf1c59b);
   graphics.fillCircle(16, 11, 10);

   graphics.fillStyle(0x4a3328);
   graphics.fillRoundedRect(6, 1, 20, 8, 4);

   graphics.fillStyle(0xffffff);
   graphics.fillCircle(12, 11, 2);
   graphics.fillCircle(20, 11, 2);

   graphics.generateTexture("player-character", 32, 40);
   graphics.destroy();

   this.player = this.add.image(
     this.worldWidth / 2,
     this.worldHeight / 2,
     "player-character"
   );

   this.player.setDepth(500);
 }

 private updatePlayer(dt: number) {
   let dx = 0;
   let dy = 0;

   if (this.cursors.left.isDown || this.keys.A.isDown) dx -= 1;
   if (this.cursors.right.isDown || this.keys.D.isDown) dx += 1;
   if (this.cursors.up.isDown || this.keys.W.isDown) dy -= 1;
   if (this.cursors.down.isDown || this.keys.S.isDown) dy += 1;

   if (dx !== 0 || dy !== 0) {
     const direction = new Phaser.Math.Vector2(dx, dy).normalize();

     this.lastDirection.copy(direction);

     this.player.x += direction.x * 220 * dt;
     this.player.y += direction.y * 220 * dt;
   }

   this.player.x = Phaser.Math.Clamp(
     this.player.x,
     20,
     this.worldWidth - 20
   );

   this.player.y = Phaser.Math.Clamp(
     this.player.y,
     20,
     this.worldHeight - 20
   );

   this.player.setDepth(this.player.y + 5);
 }

 // ==========================================
 // HEROES
 // ==========================================

 private createHeroes() {
   const heroData = [
     {
       name: "Sword",
       emoji: "⚔️",
       role: "melee" as HeroRole,
       damage: 20,
       defense: 2,
       hp: 120,
       healPower: 0,
       range: 48,
       cooldown: 850,
       speed: 145
     },
     {
       name: "Bow",
       emoji: "🏹",
       role: "ranged" as HeroRole,
       damage: 15,
       defense: 1,
       hp: 90,
       healPower: 0,
       range: 190,
       cooldown: 1100,
       speed: 135
     },
     {
       name: "Shield",
       emoji: "👍",
       role: "melee" as HeroRole,
       damage: 12,
       defense: 8,
       hp: 220,
       healPower: 0,
       range: 48,
       cooldown: 1250,
       speed: 125
     },
     {
       name: "Heart",
       emoji: "💚",
       role: "healer" as HeroRole,
       damage: 0,
       defense: 2,
       hp: 110,
       healPower: 22,
       range: 180,
       cooldown: 1500,
       speed: 130
     },
     {
       name: "Crystal",
       emoji: "🧙🏻‍♂️",
       role: "mage" as HeroRole,
       damage: 24,
       defense: 1,
       hp: 85,
       healPower: 0,
       range: 180,
       cooldown: 1600,
       speed: 125
     }
   ];

   heroData.forEach((data, index) => {
     const sprite = this.add.text(
       this.player.x + (index - 2) * 35,
       this.player.y + 55,
       data.emoji,
       { fontSize: "27px" }
     );

     sprite.setOrigin(0.5);
     sprite.setDepth(510 + index);

     const hpBar = this.add.graphics();
     hpBar.setDepth(520 + index);

     const hero: Hero = {
       name: data.name,
       emoji: data.emoji,
       role: data.role,

       baseDamage: data.damage,
       baseDefense: data.defense,
       baseMaxHp: data.hp,
       baseHealPower: data.healPower,

       damage: data.damage,
       defense: data.defense,
       maxHp: data.hp,
       hp: data.hp,
       healPower: data.healPower,

       cardLevel: 1,
       cardCount: 0,

       attackRange: data.range,
       attackCooldown: data.cooldown,
       moveSpeed: data.speed,

       sprite,
       hpBar,

       state: "FOLLOW",
       target: null,
       nextAttackAt: 0,
       respawnAt: 0,
       alive: true
     };

     this.heroes.push(hero);
     this.updateHeroHealthBar(hero);
   });

   this.recalculateAllHeroStats();
 }

 // ==========================================
 // HERO GROWTH SYSTEM
 // ==========================================

 private recalculateAllHeroStats() {
   for (const hero of this.heroes) {
     this.recalculateHeroStats(hero);
   }

   this.refreshHeroInfo();
 }

 private recalculateHeroStats(hero: Hero) {
   const oldMaxHp = hero.maxHp;
   const oldHpRatio = oldMaxHp > 0 ? hero.hp / oldMaxHp : 1;

   const playerLevelBonus = this.playerLevel - 1;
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

 private setHeroCardLevel(hero: Hero, newLevel: number) {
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

 // ==========================================
 // HERO CARD SYSTEM
 // ==========================================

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

 private toggleCardPanel() {
   this.cardPanelOpen = !this.cardPanelOpen;

   if (this.cardPanelOpen) {
     this.refreshCardPanel();
   } else {
     this.destroyCardPanel();
   }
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
   const object = this.add.text(x, y, text, {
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
   const button = this.add.text(x, y, text, {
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

   const background = this.add.rectangle(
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

 // ==========================================
 // PLAYER EXP SYSTEM
 // ==========================================

 private gainPlayerExp(amount: number) {
   if (amount <= 0) return;

   this.playerExp += amount;

   this.showFloatingText(
     this.player.x,
     this.player.y - 45,
     `+${amount} EXP`,
     "#a9e7ff"
   );

   while (this.playerExp >= this.playerExpToNext) {
     this.playerExp -= this.playerExpToNext;
     this.levelUpPlayer();
   }

   this.refreshPlayerUI();
 }

 private levelUpPlayer() {
   this.playerLevel++;

   this.playerExpToNext = Math.round(
     100 + (this.playerLevel - 1) * 50
   );

   this.recalculateAllHeroStats();

   this.levelUpText.setText(
     `LEVEL UP!\nPLAYER Lv.${this.playerLevel}`
   );

   this.levelUpText.setVisible(true);
   this.levelUpText.setAlpha(1);
   this.levelUpText.setScale(0.8);

   this.tweens.add({
     targets: this.levelUpText,
     scale: 1,
     alpha: 0,
     duration: 1800,
     ease: "Cubic.Out",
     onComplete: () => {
       this.levelUpText.setVisible(false);
       this.levelUpText.setAlpha(1);
       this.levelUpText.setScale(1);
     }
   });

   this.showFloatingText(
     this.player.x,
     this.player.y - 65,
     "PLAYER LEVEL UP!",
     "#fff29a"
   );

   this.refreshPlayerUI();
 }

 private refreshPlayerUI() {
   this.playerLevelText.setText(
     `PLAYER LEVEL  ${this.playerLevel}`
   );

   this.playerExpText.setText(
     `EXP  ${this.playerExp} / ${this.playerExpToNext}`
   );

   this.playerExpBar.clear();

   const barWidth = 230;

   const ratio = Phaser.Math.Clamp(
     this.playerExp / this.playerExpToNext,
     0,
     1
   );

   this.playerExpBar.fillStyle(0x27372b, 0.9);
   this.playerExpBar.fillRoundedRect(
     18,
     88,
     barWidth,
     9,
     4
   );

   this.playerExpBar.fillStyle(0x76d9ff);
   this.playerExpBar.fillRoundedRect(
     18,
     88,
     barWidth * ratio,
     9,
     4
   );
 }

 private refreshHeroInfo() {
   if (!this.heroInfoText) return;

   const lines = this.heroes.map(hero => {
     return `${hero.emoji} ${hero.name} Lv.${hero.cardLevel}  (${hero.cardCount} cards)`;
   });

   this.heroInfoText.setText(
     "HERO CARD LEVELS\n" + lines.join("\n")
   );
 }

 private refreshStatus() {
   if (!this.statusText) return;

   const remaining = this.enemies.filter(
     enemy => enemy.alive
   ).length;

   const aliveHeroes = this.heroes.filter(
     hero => hero.alive
   ).length;

   this.statusText.setText(
     `Enemies: ${remaining}   Heroes alive: ${aliveHeroes}/5   Tickets: ${this.drawTickets}`
   );
 }

 // ==========================================
 // ENEMIES
 // ==========================================

 private createEnemies() {
   this.createEnemy(730, 420, 180, 60);
   this.createEnemy(1030, 610, 240, 90);
 }

 private createEnemy(
   x: number,
   y: number,
   hp: number,
   expReward: number
 ) {
   const body = this.add.circle(
     x, y, 23, 0x537b43
   );

   body.setStrokeStyle(3, 0x304c2d);
   body.setDepth(y);

   const label = this.add.text(
     x,
     y - 2,
     "👾",
     { fontSize: "27px" }
   );

   label.setOrigin(0.5);
   label.setDepth(y + 1);

   const hpBar = this.add.graphics();
   hpBar.setDepth(y + 2);

   const enemy: Enemy = {
     x,
     y,
     hp,
     maxHp: hp,
     expReward,
     alive: true,
     body,
     label,
     hpBar,
     nextAttackAt: 0
   };

   this.enemies.push(enemy);

   this.updateEnemyHealthBar(enemy);
 }

 // ==========================================
 // UI
 // ==========================================

 private createUI() {
   this.add.text(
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

   this.add.text(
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

   this.playerLevelText = this.add.text(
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

   this.playerExpText = this.add.text(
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

   this.playerExpBar = this.add.graphics()
     .setScrollFactor(0)
     .setDepth(1000);

   this.statusText = this.add.text(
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

   this.heroInfoText = this.add.text(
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

   this.cardToggleText = this.add.text(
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

   this.cardToggleText.on("pointerdown", () => {
     this.toggleCardPanel();
   });

   this.levelUpText = this.add.text(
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

   this.levelUpText.setOrigin(0.5);
   this.levelUpText.setScrollFactor(0);
   this.levelUpText.setDepth(1200);
   this.levelUpText.setVisible(false);

   this.victoryText = this.add.text(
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
 }

 // ==========================================
 // MAIN UPDATE
 // ==========================================

 update(_time: number, delta: number) {
   const dt = Math.min(delta, 50) / 1000;

   if (Phaser.Input.Keyboard.JustDown(this.cardKey)) {
     this.toggleCardPanel();
   }

   this.updatePlayer(dt);
   this.updateHeroes(dt);
   this.updateEnemies(dt);

   this.refreshStatus();

   const remaining = this.enemies.filter(
     enemy => enemy.alive
   ).length;

   if (remaining === 0) {
     this.victoryText.setVisible(true);
   }
 }

 // ==========================================
 // HERO AI
 // ==========================================

 private updateHeroes(dt: number) {
   this.heroes.forEach((hero, index) => {
     if (!hero.alive) {
       if (this.time.now >= hero.respawnAt) {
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

         if (this.time.now >= hero.nextAttackAt) {
           this.attackEnemy(hero, target);

           hero.nextAttackAt =
             this.time.now + hero.attackCooldown;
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

       if (this.time.now >= hero.nextAttackAt) {
         this.healHero(hero, injured);

         hero.nextAttackAt =
           this.time.now + hero.attackCooldown;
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

   this.tweens.add({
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
   const perpendicular = new Phaser.Math.Vector2(
     -this.lastDirection.y,
     this.lastDirection.x
   );

   const rowOffset = (index - 2) * 38;

   const behind = new Phaser.Math.Vector2(
     -this.lastDirection.x * 75,
     -this.lastDirection.y * 75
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

 // ==========================================
 // HERO ATTACKS
 // ==========================================

 private attackEnemy(hero: Hero, enemy: Enemy) {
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

   const projectile = this.add.circle(
     hero.sprite.x,
     hero.sprite.y,
     5,
     0xffe58a
   );

   projectile.setDepth(900);

   this.tweens.add({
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

 private showAttackEffect(
   hero: Hero,
   enemy: Enemy
 ) {
   hero.sprite.setScale(1.25);

   this.tweens.add({
     targets: hero.sprite,
     scale: 1,
     duration: 140
   });

   const flash = this.add.circle(
     enemy.x,
     enemy.y,
     30,
     0xffffff,
     0.35
   );

   flash.setDepth(950);

   this.tweens.add({
     targets: flash,
     alpha: 0,
     scale: 1.4,
     duration: 180,
     onComplete: () => flash.destroy()
   });
 }

 private showMageEffect(enemy: Enemy) {
   const effect = this.add.circle(
     enemy.x,
     enemy.y,
     25,
     0x9c7bff,
     0.55
   );

   effect.setDepth(950);

   this.tweens.add({
     targets: effect,
     scale: 3,
     alpha: 0,
     duration: 350,
     onComplete: () => effect.destroy()
   });
 }

 // ==========================================
 // ENEMY AI
 // ==========================================

 private updateEnemies(dt: number) {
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
     } else if (this.time.now >= enemy.nextAttackAt) {
       this.attackHero(enemy, target);

       enemy.nextAttackAt = this.time.now + 1400;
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

 private attackHero(_enemy: Enemy, hero: Hero) {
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

   this.time.delayedCall(150, () => {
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
   hero.respawnAt = this.time.now + 5000;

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

 private reviveHero(hero: Hero, index: number) {
   hero.alive = true;
   hero.hp = hero.maxHp;
   hero.target = null;
   hero.state = "RETURN";
   hero.nextAttackAt = this.time.now + 1000;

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

 // ==========================================
 // DAMAGE AND ENEMY DEATH
 // ==========================================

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

   // EXP belongs to the player.
   this.gainPlayerExp(enemy.expReward);

   // Each defeated enemy grants one draw ticket.
   this.drawTickets += 1;

   this.showFloatingText(
     enemy.x,
     enemy.y - 60,
     "+1 DRAW TICKET",
     "#d7c1ff"
   );

   this.refreshStatus();

   if (this.cardPanelOpen) {
     this.refreshCardPanel();
   }

   this.tweens.add({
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

 // ==========================================
 // HEALTH BARS
 // ==========================================

 private updateEnemyHealthBar(enemy: Enemy) {
   const width = 48;
   const height = 6;
   const x = enemy.x - width / 2;
   const y = enemy.y - 39;

   enemy.hpBar.clear();

   enemy.hpBar.fillStyle(0x342d2a);
   enemy.hpBar.fillRoundedRect(
     x - 1,
     y - 1,
     width + 2,
     height + 2,
     3
   );

   const ratio = enemy.hp / enemy.maxHp;

   enemy.hpBar.fillStyle(
     ratio > 0.5 ? 0x67d36a :
     ratio > 0.25 ? 0xe8c94b :
     0xe65c4e
   );

   enemy.hpBar.fillRoundedRect(
     x,
     y,
     width * ratio,
     height,
     2
   );
 }

 private updateHeroHealthBar(hero: Hero) {
   const width = 32;
   const height = 4;

   const x = hero.sprite.x - width / 2;
   const y = hero.sprite.y - 24;

   hero.hpBar.clear();

   if (!hero.alive) return;

   hero.hpBar.fillStyle(0x342d2a);
   hero.hpBar.fillRoundedRect(
     x - 1,
     y - 1,
     width + 2,
     height + 2,
     2
   );

   const ratio = hero.hp / hero.maxHp;

   hero.hpBar.fillStyle(
     ratio > 0.5 ? 0x67d36a :
     ratio > 0.25 ? 0xe8c94b :
     0xe65c4e
   );

   hero.hpBar.fillRoundedRect(
     x,
     y,
     width * ratio,
     height,
     2
   );

   hero.hpBar.setDepth(hero.sprite.y + 11);
 }

 // ==========================================
 // FLOATING TEXT
 // ==========================================

 private showFloatingText(
   x: number,
   y: number,
   message: string,
   color: string
 ) {
   const text = this.add.text(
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

   this.tweens.add({
     targets: text,
     y: y - 35,
     alpha: 0,
     duration: 650,
     onComplete: () => text.destroy()
   });
 }
}

// ==========================================
// GAME CONFIG
// ==========================================

const config: Phaser.Types.Core.GameConfig = {
 type: Phaser.AUTO,
 width: 960,
 height: 540,
 parent: "game-canvas",
 backgroundColor: "#789b68",

 scale: {
   mode: Phaser.Scale.FIT,
   autoCenter: Phaser.Scale.CENTER_BOTH
 },

 scene: [ForestScene]
};

new Phaser.Game(config);