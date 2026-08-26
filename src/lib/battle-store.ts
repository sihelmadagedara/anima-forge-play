import { useSyncExternalStore } from "react";
import { buildCombatants } from "./units";

export type BattleLogEntry = { id: number; text: string };

export type EnemyState = {
  key: string;
  name: string;
  title: string;
  kind: "golem" | "beast";
  hp: number;
  maxHP: number;
  hudGradient: string;
  swatch: string;
};

export type BattleSnapshot = {
  dragonHP: number;
  dragonMaxHP: number;
  enemies: EnemyState[];
  log: BattleLogEntry[];
  winner: "dragon" | "enemy" | null;
  battleId: number;
  speciesId: string;
};

function freshEnemies(): EnemyState[] {
  return buildCombatants().map((c) => ({
    key: c.key,
    name: c.name,
    title: c.title,
    kind: c.kind,
    hp: c.maxHP,
    maxHP: c.maxHP,
    hudGradient: c.hudGradient,
    swatch: c.swatch,
  }));
}

const initial: BattleSnapshot = {
  dragonHP: 200,
  dragonMaxHP: 200,
  enemies: freshEnemies(),
  log: [
    {
      id: 0,
      text: "Golems and wild beasts close in across the mountain valley!",
    },
  ],
  winner: null,
  battleId: 0,
  speciesId: "fire",
};

let state: BattleSnapshot = initial;
const listeners = new Set<() => void>();
let logId = 0;

function emit() {
  listeners.forEach((l) => l());
}

export const battleStore = {
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  },
  getSnapshot(): BattleSnapshot {
    return state;
  },
  patch(p: Partial<BattleSnapshot>) {
    state = { ...state, ...p };
    emit();
  },
  addLog(text: string) {
    const entry = { id: ++logId, text };
    state = { ...state, log: [...state.log.slice(-5), entry] };
    emit();
  },
  setEnemyHP(key: string, hp: number) {
    state = {
      ...state,
      enemies: state.enemies.map((e) => (e.key === key ? { ...e, hp } : e)),
    };
    emit();
  },
  restart() {
    state = {
      ...initial,
      speciesId: state.speciesId,
      enemies: freshEnemies(),
      log: [{ id: ++logId, text: "A new hunt begins in the valley!" }],
      battleId: state.battleId + 1,
    };
    emit();
  },
  selectDragon(speciesId: string, dragonName: string) {
    state = {
      ...initial,
      speciesId,
      enemies: freshEnemies(),
      log: [{ id: ++logId, text: `${dragonName} takes to the skies!` }],
      battleId: state.battleId + 1,
    };
    emit();
  },
};

export function useBattleStore(): BattleSnapshot {
  return useSyncExternalStore(
    battleStore.subscribe,
    battleStore.getSnapshot,
    () => initial,
  );
}
