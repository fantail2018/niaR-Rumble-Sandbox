import Phaser from "phaser";
import { HERO_DATA } from "../data/heroData";
import { ENEMY_DATA } from "../data/enemyData";
import type { Hero } from "../types/Hero";
import type { Enemy } from "../types/Enemy";
import { PlayerSystem } from "../systems/PlayerSystem";
import { HeroGrowthSystem } from "../systems/HeroGrowthSystem";
import { CardSystem } from "../systems/CardSystem";
import { HeroAISystem } from "../systems/HeroAISystem";
import { EnemyAISystem } from "../systems/EnemyAISystem";
import { CombatSystem } from "../systems/CombatSystem";
import { GameUISystem } from "../systems/GameUISystem";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../config/worldConfig";

export class ForestScene extends Phaser.Scene {
 private readonly worldWidth = WORLD_WIDTH;
 private readonly worldHeight = WORLD_HEIGHT;

 private player!: Phaser.GameObjects.Image;
 private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
 private keys!: Record<string, Phaser.Input.Keyboard.Key>;
 private cardKey!: Phaser.Input.Keyboard.Key;

 private heroes: Hero[] = [];
 private enemies: Enemy[] = [];

 // Systems
 private playerSystem!: PlayerSystem;
 private heroGrowthSystem!: HeroGrowthSystem;
 private cardSystem!: CardSystem;
 private heroAISystem!: HeroAISystem;
 private enemyAISystem!: EnemyAISystem;
 private combatSystem!: CombatSystem;
 private uiSystem!: GameUISystem;

 constructor() {
   super("ForestScene");
 }

 create() {
   this.createWorld();
   this.createPlayer();
   this.createHeroes();
   this.createEnemies();

   this.uiSystem = new GameUISystem(this, this.heroes, this.enemies);
   const uiElements = this.uiSystem.create(
     () => this.cardSystem.toggleCardPanel()
   );

   // Draw the initial health bars after the UI system is ready.
   this.heroes.forEach(hero => this.uiSystem.updateHeroHealthBar(hero));
   this.enemies.forEach(enemy => this.uiSystem.updateEnemyHealthBar(enemy));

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

   this.playerSystem = new PlayerSystem(
     this,
     this.player,
     this.worldWidth,
     this.worldHeight,
     this.cursors,
     this.keys,
     uiElements.playerLevelText,
     uiElements.playerExpText,
     uiElements.playerExpBar,
     uiElements.levelUpText,
     () => this.heroGrowthSystem.recalculateAllHeroStats(),
     (x, y, message, color) =>
       this.uiSystem.showFloatingText(x, y, message, color)
   );

   this.heroGrowthSystem = new HeroGrowthSystem(
     this.heroes,
     () => this.playerSystem.level,
     hero => this.uiSystem.updateHeroHealthBar(hero),
     () => this.uiSystem.refreshHeroInfo(),
     (x, y, message, color) =>
       this.uiSystem.showFloatingText(x, y, message, color)
   );

   this.cardSystem = new CardSystem(
     this,
     this.heroes,
     (hero, newLevel) =>
       this.heroGrowthSystem.setHeroCardLevel(hero, newLevel),
     this.player,
     () => this.uiSystem.refreshHeroInfo(),
     () => this.uiSystem.refreshStatus(this.cardSystem.getDrawTickets()),
     (x, y, message, color) =>
       this.uiSystem.showFloatingText(x, y, message, color)
   );

   this.combatSystem = new CombatSystem(
     this,
     this.enemies,
     enemy => this.uiSystem.updateEnemyHealthBar(enemy),
     (x, y, message, color) =>
       this.uiSystem.showFloatingText(x, y, message, color),
     amount => this.playerSystem.gainExp(amount),
     (x, y) => this.cardSystem.grantKillTicket(x, y)
   );

   this.heroAISystem = new HeroAISystem(
     this,
     this.heroes,
     this.enemies,
     this.player,
     () => this.playerSystem.lastDirection,
     hero => this.uiSystem.updateHeroHealthBar(hero),
     (x, y, message, color) =>
       this.uiSystem.showFloatingText(x, y, message, color),
     (hero, enemy) => this.combatSystem.attackEnemy(hero, enemy)
   );

   this.enemyAISystem = new EnemyAISystem(
     this,
     this.heroes,
     this.enemies,
     enemy => this.uiSystem.updateEnemyHealthBar(enemy),
     hero => this.uiSystem.updateHeroHealthBar(hero),
     (x, y, message, color) =>
       this.uiSystem.showFloatingText(x, y, message, color)
   );

   this.heroGrowthSystem.recalculateAllHeroStats();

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

   this.playerSystem.refreshUI();
   this.uiSystem.refreshHeroInfo();
   this.uiSystem.refreshStatus(this.cardSystem.getDrawTickets());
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

 // ==========================================
 // HEROES
 // ==========================================

 private createHeroes() {
   HERO_DATA.forEach((data, index) => {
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
   });
 }

 // ==========================================
 // ENEMIES
 // ==========================================

 private createEnemies() {
   for (const data of ENEMY_DATA) {
     this.createEnemy(data.x, data.y, data.hp, data.expReward);
   }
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
 }

 // ==========================================
 // MAIN UPDATE
 // ==========================================

 update(_time: number, delta: number) {
   const dt = Math.min(delta, 50) / 1000;

   if (Phaser.Input.Keyboard.JustDown(this.cardKey)) {
     this.cardSystem.toggleCardPanel();
   }

   this.playerSystem.update(dt);
   this.heroAISystem.update(dt);
   this.enemyAISystem.update(dt);

   this.uiSystem.refreshStatus(this.cardSystem.getDrawTickets());

   const remaining = this.enemies.filter(
     enemy => enemy.alive
   ).length;

   this.uiSystem.updateVictory(remaining);
 }
}
