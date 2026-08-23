import { useSyncExternalStore } from "react";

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
};

const initial: BattleSnapshot = {
  dragonHP: 200,
  dragonMaxHP: 200,
  enemyHP: 150,
  enemyMaxHP: 150,
  log: [{ id: 0, text: "A wild Iron Golem appears!" }],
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
  restart() {
    state = {
      ...initial,
      speciesId: state.speciesId,
      log: [{ id: ++logId, text: "A new battle begins!" }],
      battleId: state.battleId + 1,
    };
    emit();
  },
  selectDragon(speciesId: string, dragonName: string) {
    if (speciesId === state.speciesId && state.battleId >= 0) {
      state = {
        ...initial,
        speciesId,
        log: [{ id: ++logId, text: `${dragonName} takes to the skies!` }],
        battleId: state.battleId + 1,
      };
      emit();
    }
  },
};

export function useBattleStore(): BattleSnapshot {
  return useSyncExternalStore(
    battleStore.subscribe,
    battleStore.getSnapshot,
    () => initial,
  );
}
