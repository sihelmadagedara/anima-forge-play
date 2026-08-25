export type DragonSpecies = {
  id: "fire" | "ice" | "emerald" | "ender";
  /** Dragon's given name, used in HUD + logs */
  name: string;
  /** Species label, e.g. "Fire Dragon" */
  title: string;
  /** Verb phrase for the attack log, e.g. "breathes fire" */
  breathVerb: string;
  colors: {
    body: string;
    belly: string;
    wing: string;
    horn: string;
    eye: string;
    eyeEmissive: string;
    breathOuter: string;
    breathInner: string;
    breathLight: string;
  };
  /** Breath particle gradient (HSL) */
  particle: { hueMin: number; hueMax: number };
  /** Signature ability, named after the dragon's element (R key) */
  ability: {
    name: string;
    desc: string;
    kind: "inferno" | "glacial" | "venom" | "void";
    damage: number;
    /** Seconds before it can be used again */
    cooldown: number;
  };
  /** Tailwind gradient classes for the HUD health bar */
  hudGradient: string;
  /** Swatch color for the dragon selector */
  swatch: string;
};

export const DRAGONS: DragonSpecies[] = [
  {
    id: "fire",
    name: "Emberfang",
    title: "Fire Dragon",
    breathVerb: "breathes fire",
    colors: {
      body: "#8c2f1b",
      belly: "#d9a05b",
      wing: "#5c1d10",
      horn: "#e8dcc8",
      eye: "#ffcf3f",
      eyeEmissive: "#ff9d00",
      breathOuter: "#ff6a00",
      breathInner: "#ffd23f",
      breathLight: "#ff7b1c",
    },
    particle: { hueMin: 0, hueMax: 0.11 },
    ability: {
      name: "Inferno Nova",
      desc: "Emberfang erupts in a ring of fire — 45 dmg in melee range",
      kind: "inferno",
      damage: 45,
      cooldown: 9,
    },
    hudGradient: "bg-gradient-to-r from-red-700 to-orange-500",
    swatch: "#e2571b",
  },
  {
    id: "ice",
    name: "Frostmaw",
    title: "Ice Dragon",
    breathVerb: "unleashes a frost blast",
    colors: {
      body: "#3f7fb8",
      belly: "#e3f4ff",
      wing: "#275d8c",
      horn: "#dff4ff",
      eye: "#d6f6ff",
      eyeEmissive: "#4fd8ff",
      breathOuter: "#3fb9ff",
      breathInner: "#c9f1ff",
      breathLight: "#5fd4ff",
    },
    particle: { hueMin: 0.52, hueMax: 0.58 },
    ability: {
      name: "Glacial Prison",
      desc: "Frostmaw freezes the golem solid for 3s — 22 dmg",
      kind: "glacial",
      damage: 22,
      cooldown: 10,
    },
    hudGradient: "bg-gradient-to-r from-sky-600 to-cyan-300",
    swatch: "#4fb3e8",
  },
  {
    id: "emerald",
    name: "Verdanth",
    title: "Emerald Dragon",
    breathVerb: "spits venom breath",
    colors: {
      body: "#1e7a46",
      belly: "#b8e6a0",
      wing: "#14532d",
      horn: "#f0e6c8",
      eye: "#eaffb0",
      eyeEmissive: "#7dff4f",
      breathOuter: "#22c55e",
      breathInner: "#bbf7d0",
      breathLight: "#4ade80",
    },
    particle: { hueMin: 0.3, hueMax: 0.38 },
    ability: {
      name: "Venom Nova",
      desc: "Verdanth poisons the golem — 6 dmg per second for 6s",
      kind: "venom",
      damage: 12,
      cooldown: 11,
    },
    hudGradient: "bg-gradient-to-r from-emerald-700 to-lime-400",
    swatch: "#2fae5f",
  },
  {
    id: "ender",
    name: "Nyxarion",
    title: "Ender Dragon",
    breathVerb: "erupts with void energy",
    colors: {
      body: "#241533",
      belly: "#4a3566",
      wing: "#150b22",
      horn: "#6b4fa0",
      eye: "#e6c8ff",
      eyeEmissive: "#b366ff",
      breathOuter: "#8b3dff",
      breathInner: "#e0b3ff",
      breathLight: "#a855f7",
    },
    particle: { hueMin: 0.72, hueMax: 0.8 },
    ability: {
      name: "Void Rift",
      desc: "Nyxarion tears a rift — 35 dmg at any range",
      kind: "void",
      damage: 35,
      cooldown: 10,
    },
    hudGradient: "bg-gradient-to-r from-purple-800 to-fuchsia-400",
    swatch: "#8b3dff",
  },
];

export function getDragon(id: string): DragonSpecies {
  return DRAGONS.find((d) => d.id === id) ?? DRAGONS[0]!;
}
