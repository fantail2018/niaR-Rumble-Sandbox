import Phaser from "phaser";
import { ForestScene } from "../scenes/ForestScene";

export const GAME_CONFIG: Phaser.Types.Core.GameConfig = {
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
