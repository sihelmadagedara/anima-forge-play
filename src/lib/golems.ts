export type GolemSpecies = {
  id: "iron" | "ice" | "vines";
  /** Golem's given name, used in HUD + logs */
  name: string;
  /** Species label, e.g. "Ice Golem" */
  title: string;
  colors: {
    stone: string;
    stoneDark: string;
    eye: string;
    eyeEmissive: string;
    /** Thrown projectile color */
    rock: string;
  };
  maxHP: number;
  moveSpeed: number;
  attackDamage: number;
  rockDamage: number;
  /** Signature ability, themed after the golem's element */
  ability: {
    name: string;
    desc: string;
    kind: "slam" | "chill" | "entangle";
  };
  /** Log verb phrase for the ranged attack, e.g. "launches ice shards" */
  rockVerb: string;
  /** Projectile name for hit logs, e.g. "Ice shard" */
  rockName: string;
  /** Log line fragment when defeated, e.g. "shatters into a thousand shards" */
  defeatText: string;
  /** Tailwind gradient classes for the HUD health bar */
  hudGradient: string;
  /** Swatch color for the golem selector */
  swatch: string;
};

export const GOLEMS: GolemSpecies[] = [
  {
    id: "iron",
    name: "Ferrus",
    title: "Iron Golem",
    colors: {
      stone: "#6b7280",
      stoneDark: "#4b5563",
      eye: "#7dd3fc",
      eyeEmissive: "#38bdf8",
      rock: "#57534e",
    },
    maxHP: 160,
    moveSpeed: 3.2,
    attackDamage: 12,
    rockDamage: 12,
    ability: {
      name: "Crushing Boulder",
      desc: "Boulders hit for heavy damage",
      kind: "slam",
    },
    rockVerb: "hurls a crushing boulder",
    rockName: "Boulder",
    defeatText: "crumbles to rubble",
    hudGradient: "bg-gradient-to-r from-slate-500 to-sky-400",
    swatch: "#8a94a6",
  },
  {
    id: "ice",
    name: "Glacior",
    title: "Ice Golem",
    colors: {
      stone: "#9cc8e8",
      stoneDark: "#5b8fb8",
      eye: "#d9f6ff",
      eyeEmissive: "#22d3ee",
      rock: "#bfe8ff",
    },
    maxHP: 130,
    moveSpeed: 3.8,
    attackDamage: 9,
    rockDamage: 6,
    ability: {
      name: "Chilling Shards",
      desc: "Ice shards halve dragon speed for 3s",
      kind: "chill",
    },
    rockVerb: "launches ice shards",
    rockName: "Ice shard",
    defeatText: "shatters into a thousand shards",
    hudGradient: "bg-gradient-to-r from-cyan-500 to-sky-200",
    swatch: "#7cd4f7",
  },
  {
    id: "vines",
    name: "Sylvarok",
    title: "Vines Golem",
    colors: {
      stone: "#4a6741",
      stoneDark: "#33502e",
      eye: "#e7ffb8",
      eyeEmissive: "#84cc16",
      rock: "#3f5a34",
    },
    maxHP: 180,
    moveSpeed: 2.7,
    attackDamage: 11,
    rockDamage: 6,
    ability: {
      name: "Entangling Vines",
      desc: "Thorned vines root the dragon for 2.5s",
      kind: "entangle",
    },
    rockVerb: "slings thorned vines",
    rockName: "Thorn vine",
    defeatText: "wilts into a heap of mulch",
    hudGradient: "bg-gradient-to-r from-green-700 to-lime-400",
    swatch: "#5da24a",
  },
];

export function getGolem(id: string): GolemSpecies {
  return GOLEMS.find((g) => g.id === id) ?? GOLEMS[0]!;
}
