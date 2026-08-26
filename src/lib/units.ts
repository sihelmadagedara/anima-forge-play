import { GOLEMS, type GolemSpecies } from "./golems";
import { BEASTS, type BeastSpecies } from "./beasts";

export type Combatant = {
  key: string;
  name: string;
  title: string;
  kind: "golem" | "beast";
  golem?: GolemSpecies;
  beast?: BeastSpecies;
  maxHP: number;
  moveSpeed: number;
  attackDamage: number;
  attackRange: number;
  flying: boolean;
  abilityName: string;
  abilityDesc: string;
  defeatText: string;
  hudGradient: string;
  swatch: string;
  /** Spawn position on the arena floor */
  spawn: [number, number];
};

/** Everything the dragon has to fight: all three golems plus the mountain beasts. */
export function buildCombatants(): Combatant[] {
  const golems: Combatant[] = GOLEMS.map((g, i) => ({
    key: `golem-${g.id}`,
    name: g.name,
    title: g.title,
    kind: "golem",
    golem: g,
    maxHP: g.maxHP,
    moveSpeed: g.moveSpeed,
    attackDamage: g.attackDamage,
    attackRange: 2.6,
    flying: false,
    abilityName: g.ability.name,
    abilityDesc: g.ability.desc,
    defeatText: g.defeatText,
    hudGradient: g.hudGradient,
    swatch: g.swatch,
    spawn: ringPos(i, GOLEMS.length, 26, 0),
  }));

  const beasts: Combatant[] = BEASTS.map((b, i) => ({
    key: `beast-${b.id}`,
    name: b.name,
    title: b.title,
    kind: "beast",
    beast: b,
    maxHP: b.maxHP,
    moveSpeed: b.moveSpeed,
    attackDamage: b.attackDamage,
    attackRange: b.attackRange,
    flying: b.flying,
    abilityName: b.ability.name,
    abilityDesc: b.ability.desc,
    defeatText: b.defeatText,
    hudGradient: b.hudGradient,
    swatch: b.swatch,
    spawn: ringPos(i, BEASTS.length, 40, 0.4),
  }));

  return [...golems, ...beasts];
}

function ringPos(
  i: number,
  count: number,
  radius: number,
  offset: number,
): [number, number] {
  const a = (i / count) * Math.PI * 2 + offset;
  return [Math.cos(a) * radius, Math.sin(a) * radius];
}
