import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EnemyModel, type EnemyAnim } from "./EnemyModel";
import { BeastModel, type BeastAnim } from "./BeastModel";
import type { Combatant } from "@/lib/units";

export type UnitRuntime = {
  c: Combatant;
  group: THREE.Group | null;
  hp: number;
  dead: boolean;
  /** Applies damage from the dragon; returns true if this hit was lethal */
  takeDamage: (amount: number, t: number) => boolean;
  /** Crowd-control applied by dragon abilities (clock time) */
  frozenUntil: number;
  poisonedUntil: number;
  nextPoisonTick: number;
};

export type UnitApi = {
  damageDragon: (amount: number, label: string) => void;
  addLog: (text: string) => void;
  setEnemyHP: (key: string, hp: number) => void;
  onDeath: (unit: UnitRuntime) => void;
  isOver: () => boolean;
  dragonHP: () => number;
};

const ARENA_RADIUS = 78;

export function EnemyUnit({
  c,
  battleId,
  dragonRef,
  registry,
  api,
}: {
  c: Combatant;
  battleId: number;
  dragonRef: React.RefObject<THREE.Group | null>;
  registry: React.RefObject<Record<string, UnitRuntime>>;
  api: UnitApi;
}) {
  const group = useRef<THREE.Group>(null);
  const golemAnim = useRef<EnemyAnim>({
    attackUntil: 0,
    dead: false,
    frozenUntil: 0,
    poisonedUntil: 0,
  });
  const beastAnim = useRef<BeastAnim>({
    attackUntil: 0,
    dead: false,
    specialUntil: 0,
  });

  const local = useRef({
    nextAttack: 0,
    nextSpecial: 6 + Math.random() * 6,
    nextRock: 3 + Math.random() * 4,
    speedBoostUntil: 0,
    diveUntil: 0,
    rockActive: false,
    rockPos: new THREE.Vector3(),
    rockVel: new THREE.Vector3(),
  });

  const rockMesh = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  // Register / reset this unit whenever a new battle starts
  useEffect(() => {
    const unit: UnitRuntime = {
      c,
      group: group.current,
      hp: c.maxHP,
      dead: false,
      frozenUntil: 0,
      poisonedUntil: 0,
      nextPoisonTick: 0,
      takeDamage(amount, t) {
        if (unit.dead) return false;
        unit.hp = Math.max(0, unit.hp - amount);
        api.setEnemyHP(c.key, unit.hp);
        if (unit.hp <= 0) {
          unit.dead = true;
          golemAnim.current.dead = true;
          beastAnim.current.dead = true;
          api.addLog(`${c.name} the ${c.title} ${c.defeatText}!`);
          api.onDeath(unit);
          return true;
        }
        void t;
        return false;
      },
    };
    registry.current[c.key] = unit;

    golemAnim.current = {
      attackUntil: 0,
      dead: false,
      frozenUntil: 0,
      poisonedUntil: 0,
    };
    beastAnim.current = { attackUntil: 0, dead: false, specialUntil: 0 };
    local.current.nextAttack = 0;
    local.current.nextSpecial = 6 + Math.random() * 6;
    local.current.nextRock = 3 + Math.random() * 4;
    local.current.rockActive = false;

    if (group.current) {
      group.current.position.set(
        c.spawn[0],
        c.flying ? 7 : 0,
        c.spawn[1],
      );
      group.current.rotation.set(0, 0, 0);
      group.current.scale.setScalar(1);
    }
    return () => {
      delete registry.current[c.key];
    };
  }, [battleId, c, api, registry]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const unit = registry.current[c.key];
    const self = group.current;
    const dragon = dragonRef.current;
    if (!unit || !self || !dragon) return;
    unit.group = self;

    // Mirror crowd-control onto the visual model
    golemAnim.current.frozenUntil = unit.frozenUntil;
    golemAnim.current.poisonedUntil = unit.poisonedUntil;

    if (unit.dead) {
      // Sink slightly and stop acting
      if (c.flying && self.position.y > 0.2) {
        self.position.y = Math.max(0.2, self.position.y - 6 * delta);
      }
      if (rockMesh.current) rockMesh.current.visible = false;
      return;
    }

    if (api.isOver() || api.dragonHP() <= 0) return;
    const frozen = t < unit.frozenUntil;
    const L = local.current;

    // ---- Face the dragon ----
    dummy.position.copy(self.position);
    dummy.lookAt(
      dragon.position.x,
      c.flying ? dragon.position.y : self.position.y,
      dragon.position.z,
    );
    if (!frozen) {
      self.quaternion.slerp(dummy.quaternion, 1 - Math.exp(-4 * delta));
    }

    const dist = self.position.distanceTo(dragon.position);
    const groundDist = Math.hypot(
      dragon.position.x - self.position.x,
      dragon.position.z - self.position.z,
    );
    const airborne = dragon.position.y > 3;

    // ---- Signature abilities ----
    if (!frozen && t >= L.nextSpecial) {
      if (c.kind === "beast" && c.beast) {
        const ab = c.beast.ability;
        if (ab.kind === "howl" && groundDist < 40) {
          L.nextSpecial = t + ab.cooldown;
          L.speedBoostUntil = t + 4;
          beastAnim.current.specialUntil = t + 1;
          api.addLog(`${c.name} lets out a ${ab.name} — it charges in fast!`);
        } else if (ab.kind === "gore" && groundDist < 14 && !airborne) {
          L.nextSpecial = t + ab.cooldown;
          L.speedBoostUntil = t + 1.6;
          beastAnim.current.specialUntil = t + 1.2;
          api.addLog(`${c.name} winds up a ${ab.name}!`);
        } else if (ab.kind === "dive" && dist < 22) {
          L.nextSpecial = t + ab.cooldown;
          L.diveUntil = t + 1.6;
          beastAnim.current.specialUntil = t + 1.2;
          api.addLog(`${c.name} folds its wings for a ${ab.name}!`);
        } else if (ab.kind === "crush" && dist < c.attackRange + 1.5) {
          L.nextSpecial = t + ab.cooldown;
          beastAnim.current.attackUntil = t + 0.5;
          beastAnim.current.specialUntil = t + 0.8;
          api.addLog(`${c.name} unleashes ${ab.name}!`);
          api.damageDragon(20, `${ab.name} lands!`);
        }
      }
    }

    const boosted = t < L.speedBoostUntil;
    const diving = t < L.diveUntil;
    const speed = c.moveSpeed * (boosted ? 2 : 1) * (diving ? 2.2 : 1);

    // ---- Movement ----
    if (!frozen) {
      if (c.flying) {
        // Hawks match the dragon's altitude and swoop when diving
        const targetY = diving
          ? dragon.position.y + 0.5
          : THREE.MathUtils.clamp(dragon.position.y + 3, 3, 24);
        self.position.y = THREE.MathUtils.lerp(
          self.position.y,
          targetY,
          1 - Math.exp(-2.5 * delta),
        );
        if (dist > c.attackRange) self.translateZ(speed * delta);
      } else if (!airborne || c.kind === "golem") {
        if (
          (airborne ? groundDist : dist) >
          (airborne ? 2 : c.attackRange)
        ) {
          self.translateZ(speed * delta);
        }
        self.position.y = 0;
      } else {
        // Ground beast can't reach a flying dragon — it stalks underneath
        if (groundDist > 2) self.translateZ(speed * delta);
        self.position.y = 0;
      }

      const r = Math.hypot(self.position.x, self.position.z);
      if (r > ARENA_RADIUS) {
        const k = ARENA_RADIUS / r;
        self.position.x *= k;
        self.position.z *= k;
      }
    }

    // ---- Melee attacks ----
    const canReach = c.flying || !airborne;
    if (!frozen && canReach && dist <= c.attackRange && t >= L.nextAttack) {
      L.nextAttack = t + (c.kind === "golem" ? 2 : 1.4);
      golemAnim.current.attackUntil = t + 0.5;
      beastAnim.current.attackUntil = t + 0.4;
      const bonus = diving ? 4 : boosted && c.beast?.ability.kind === "gore" ? 5 : 0;
      api.damageDragon(
        c.attackDamage + bonus,
        diving
          ? `${c.name}'s Talon Dive strikes!`
          : `${c.name} attacks!`,
      );
    }

    // ---- Golem ranged ability (boulder / ice shard / thorn vine) ----
    if (
      c.kind === "golem" &&
      c.golem &&
      !frozen &&
      airborne &&
      t >= L.nextRock &&
      !L.rockActive
    ) {
      L.nextRock = t + 3.5;
      L.rockActive = true;
      L.rockPos.copy(self.position).setY(self.position.y + 2.5);
      L.rockVel
        .copy(dragon.position)
        .setY(dragon.position.y + 1)
        .sub(L.rockPos)
        .normalize()
        .multiplyScalar(16);
      api.addLog(`${c.name} ${c.golem.rockVerb}!`);
    }

    if (L.rockActive && c.golem) {
      L.rockPos.addScaledVector(L.rockVel, delta);
      if (rockMesh.current) {
        rockMesh.current.visible = true;
        rockMesh.current.position.copy(L.rockPos);
        rockMesh.current.rotation.x += delta * 8;
        rockMesh.current.rotation.y += delta * 6;
      }
      tmp.copy(dragon.position).setY(dragon.position.y + 1);
      if (L.rockPos.distanceTo(tmp) < 1.6) {
        L.rockActive = false;
        const ab = c.golem.ability;
        if (ab.kind === "chill") {
          api.addLog(`${ab.name}! The dragon is chilled — half speed for 3s.`);
          window.dispatchEvent(
            new CustomEvent("dragon-debuff", { detail: { kind: "chill" } }),
          );
        } else if (ab.kind === "entangle") {
          api.addLog(`${ab.name}! The dragon is rooted for 2.5s.`);
          window.dispatchEvent(
            new CustomEvent("dragon-debuff", { detail: { kind: "entangle" } }),
          );
        }
        api.damageDragon(c.golem.rockDamage, `${c.golem.rockName} hits!`);
      } else if (L.rockPos.y < 0 || L.rockPos.length() > 140) {
        L.rockActive = false;
      }
      if (!L.rockActive && rockMesh.current) rockMesh.current.visible = false;
    }
  });

  return (
    <>
      <group
        ref={group}
        position={[c.spawn[0], c.flying ? 7 : 0, c.spawn[1]]}
      >
        {c.kind === "golem" && c.golem ? (
          <EnemyModel anim={golemAnim} golem={c.golem} />
        ) : c.beast ? (
          <BeastModel anim={beastAnim} beast={c.beast} />
        ) : null}
      </group>
      {c.kind === "golem" && c.golem && (
        <mesh ref={rockMesh} visible={false} castShadow>
          <dodecahedronGeometry args={[0.45, 0]} />
          <meshStandardMaterial color={c.golem.colors.rock} roughness={1} />
        </mesh>
      )}
    </>
  );
}
