import { useSyncExternalStore } from "react";
import { getGolem } from "./golems";

export type BattleLogEntry = { id: number; text: string };

export type BattleSnapshot = {
  dragonHP: number;
  dragonMaxHP: number;
  enemyHP: number;
  enemyMaxHP: number;
  log: BattleLogEntry[];
  winner: "dragon" | "enemy" | null;
  battleId: number;
  speciesId: string;
  golemId: string;
  /** Date.now() timestamp when the dragon's special ability is ready again */
  specialCooldownEnd: number;
};

const defaultGolem = getGolem("iron");

const initial: BattleSnapshot = {
  dragonHP: 200,
  dragonMaxHP: 200,
  enemyHP: defaultGolem.maxHP,
  enemyMaxHP: defaultGolem.maxHP,
  log: [
    {
      id: 0,
      text: `A wild ${defaultGolem.name} the ${defaultGolem.title} appears!`,
    },
  ],
  winner: null,
  battleId: 0,
  speciesId: "fire",
  golemId: "iron",
  specialCooldownEnd: 0,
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
  restart() {
    const golem = getGolem(state.golemId);
    state = {
      ...initial,
      speciesId: state.speciesId,
      golemId: state.golemId,
      enemyHP: golem.maxHP,
      enemyMaxHP: golem.maxHP,
      log: [{ id: ++logId, text: "A new battle begins!" }],
      battleId: state.battleId + 1,
    };
    emit();
  },
  selectDragon(speciesId: string, dragonName: string) {
    const golem = getGolem(state.golemId);
    state = {
      ...initial,
      speciesId,
      golemId: state.golemId,
      enemyHP: golem.maxHP,
      enemyMaxHP: golem.maxHP,
      log: [{ id: ++logId, text: `${dragonName} takes to the skies!` }],
      battleId: state.battleId + 1,
    };
    emit();
  },
  selectGolem(golemId: string) {
    const golem = getGolem(golemId);
    state = {
      ...initial,
      speciesId: state.speciesId,
      golemId,
      enemyHP: golem.maxHP,
      enemyMaxHP: golem.maxHP,
      log: [
        {
          id: ++logId,
          text: `A wild ${golem.name} the ${golem.title} appears!`,
        },
      ],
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
