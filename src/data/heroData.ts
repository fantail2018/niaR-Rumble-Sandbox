import type { HeroDefinition } from "../types/Hero";

// 五位英雄的基本資料
export const HERO_DATA: HeroDefinition[] = [
  {
    name: "Sword",
    emoji: "⚔️",
    role: "melee",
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
    role: "ranged",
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
    role: "melee",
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
    role: "healer",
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
    role: "mage",
    damage: 24,
    defense: 1,
    hp: 85,
    healPower: 0,
    range: 180,
    cooldown: 1600,
    speed: 125
  }
];