import Phaser from "phaser";

export class PlayerSystem {
  private playerExp = 0;
  private playerExpToNext = 100;

  public level = 1;
  public readonly lastDirection = new Phaser.Math.Vector2(0, 1);

  private readonly scene: Phaser.Scene;
  private readonly player: Phaser.GameObjects.Image;
  private readonly worldWidth: number;
  private readonly worldHeight: number;
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly levelText: Phaser.GameObjects.Text;
  private readonly expText: Phaser.GameObjects.Text;
  private readonly expBar: Phaser.GameObjects.Graphics;
  private readonly levelUpText: Phaser.GameObjects.Text;
  private readonly onLevelUp: () => void;
  private readonly showFloatingText: (
    x: number,
    y: number,
    message: string,
    color: string
  ) => void;

  constructor(
    scene: Phaser.Scene,
    player: Phaser.GameObjects.Image,
    worldWidth: number,
    worldHeight: number,
    cursors: Phaser.Types.Input.Keyboard.CursorKeys,
    keys: Record<string, Phaser.Input.Keyboard.Key>,
    levelText: Phaser.GameObjects.Text,
    expText: Phaser.GameObjects.Text,
    expBar: Phaser.GameObjects.Graphics,
    levelUpText: Phaser.GameObjects.Text,
    onLevelUp: () => void,
    showFloatingText: (
      x: number,
      y: number,
      message: string,
      color: string
    ) => void
  ) {
    this.scene = scene;
    this.player = player;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.cursors = cursors;
    this.keys = keys;
    this.levelText = levelText;
    this.expText = expText;
    this.expBar = expBar;
    this.levelUpText = levelUpText;
    this.onLevelUp = onLevelUp;
    this.showFloatingText = showFloatingText;
  }

  update(dt: number) {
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

  gainExp(amount: number) {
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

    this.refreshUI();
  }

  refreshUI() {
    this.levelText.setText(
      `PLAYER LEVEL  ${this.level}`
    );

    this.expText.setText(
      `EXP  ${this.playerExp} / ${this.playerExpToNext}`
    );

    this.expBar.clear();

    const barWidth = 230;

    const ratio = Phaser.Math.Clamp(
      this.playerExp / this.playerExpToNext,
      0,
      1
    );

    this.expBar.fillStyle(0x27372b, 0.9);
    this.expBar.fillRoundedRect(
      18,
      88,
      barWidth,
      9,
      4
    );

    this.expBar.fillStyle(0x76d9ff);
    this.expBar.fillRoundedRect(
      18,
      88,
      barWidth * ratio,
      9,
      4
    );
  }

  private levelUpPlayer() {
    this.level++;

    this.playerExpToNext = Math.round(
      100 + (this.level - 1) * 50
    );

    this.onLevelUp();

    this.levelUpText.setText(
      `LEVEL UP!\nPLAYER Lv.${this.level}`
    );

    this.levelUpText.setVisible(true);
    this.levelUpText.setAlpha(1);
    this.levelUpText.setScale(0.8);

    this.scene.tweens.add({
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

    this.refreshUI();
  }
}
