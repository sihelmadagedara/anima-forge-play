export type BeastSpecies = {
  id: "wolf" | "boar" | "hawk" | "bear";
  /** Beast's given name, used in HUD + logs */
  name: string;
  /** Species label, e.g. "Dire Wolf" */
  title: string;
  colors: {
    fur: string;
    furDark: string;
    eye: string;
    eyeEmissive: string;
  };
  maxHP: number;
  moveSpeed: number;
  attackDamage: number;
  attackRange: number;
  /** Hawks fly and can reach the dragon in the air */
  flying: boolean;
  /** Signature ability, named after the beast */
  ability: {
    name: string;
    desc: string;
    /** howl = speed burst, gore = charging dash, dive = aerial strike, crush = heavy slam */
    kind: "howl" | "gore" | "dive" | "crush";
    cooldown: number;
  };
  defeatText: string;
  hudGradient: string;
  swatch: string;
};

export const BEASTS: BeastSpecies[] = [
  {
    id: "wolf",
    name: "Direfang",
    title: "Dire Wolf",
    colors: {
      fur: "#5b5750",
      furDark: "#3a3733",
      eye: "#fff3c4",
      eyeEmissive: "#facc15",
    },
    maxHP: 60,
    moveSpeed: 6.2,
    attackDamage: 7,
    attackRange: 2.2,
    flying: false,
    ability: {
      name: "Pack Howl",
      desc: "Direfang howls and sprints at double speed",
      kind: "howl",
      cooldown: 9,
    },
    defeatText: "yelps and collapses",
    hudGradient: "bg-gradient-to-r from-stone-600 to-amber-300",
    swatch: "#6b665d",
  },
  {
    id: "boar",
    name: "Tusker",
    title: "Razor Boar",
    colors: {
      fur: "#6b4a35",
      furDark: "#4a3224",
      eye: "#ffd7a8",
      eyeEmissive: "#f97316",
    },
    maxHP: 85,
    moveSpeed: 4.6,
    attackDamage: 11,
    attackRange: 2.4,
    flying: false,
    ability: {
      name: "Gore Charge",
      desc: "Tusker charges in a tusk-first dash for 16 damage",
      kind: "gore",
      cooldown: 8,
    },
    defeatText: "tumbles snout-first into the dirt",
    hudGradient: "bg-gradient-to-r from-amber-800 to-orange-400",
    swatch: "#8a5c3d",
  },
  {
    id: "hawk",
    name: "Skytalon",
    title: "Cliff Hawk",
    colors: {
      fur: "#7c6a54",
      furDark: "#4b3f31",
      eye: "#fffbe8",
      eyeEmissive: "#fde047",
    },
    maxHP: 45,
    moveSpeed: 8.5,
    attackDamage: 6,
    attackRange: 2.6,
    flying: true,
    ability: {
      name: "Talon Dive",
      desc: "Skytalon dives from above — hits the dragon mid-flight",
      kind: "dive",
      cooldown: 6,
    },
    defeatText: "spirals out of the sky",
    hudGradient: "bg-gradient-to-r from-yellow-700 to-yellow-200",
    swatch: "#b99a5f",
  },
  {
    id: "bear",
    name: "Grumbleclaw",
    title: "Cave Bear",
    colors: {
      fur: "#4b3a2f",
      furDark: "#33261e",
      eye: "#ffe9c9",
      eyeEmissive: "#ef4444",
    },
    maxHP: 115,
    moveSpeed: 3.4,
    attackDamage: 15,
    attackRange: 2.8,
    flying: false,
    ability: {
      name: "Bone Crush",
      desc: "Grumbleclaw slams both paws down for 20 damage",
      kind: "crush",
      cooldown: 10,
    },
    defeatText: "roars one last time and falls",
    hudGradient: "bg-gradient-to-r from-stone-800 to-red-400",
    swatch: "#5e483a",
  },
];
