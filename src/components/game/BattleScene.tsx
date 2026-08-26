import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, Sky, Stars } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { DragonModel, type DragonAnim } from "./DragonModel";
import { EnemyUnit, type UnitApi, type UnitRuntime } from "./EnemyUnit";
import { MountainTerrain } from "./MountainTerrain";
import { battleStore, useBattleStore } from "@/lib/battle-store";
import { getDragon } from "@/lib/dragons";
import { buildCombatants } from "@/lib/units";

// ---- Dragon flight model (ported from DragonFlightController.cs) ----
const DRAGON = {
  forwardSpeed: 16, // always auto-flies forward
  pitchSpeed: 1.6, // W/S — dive / climb (rad/s)
  yawSpeed: 1.1, // A/D — turn left / right (rad/s)
  rollSpeed: 1.8, // Q/E — bank / roll (rad/s)
  attackRange: 10,
  attackDamage: 20,
  timeBetweenAttacks: 1.2,
  maxHP: 200,
  maxAltitude: 30,
  minAltitude: 0.4,
  specialRange: 14,
};

const DRAGON_START = new THREE.Vector3(0, 8, 0);
const ARENA_RADIUS = 78;

export function BattleScene() {
  const { battleId, speciesId } = useBattleStore();
  const species = getDragon(speciesId);
  const combatants = useMemo(() => buildCombatants(), []);

  const dragonGroup = useRef<THREE.Group>(null);
  const hitLight = useRef<THREE.PointLight>(null);
  const controls = useRef<OrbitControlsImpl>(null);
  const registry = useRef<Record<string, UnitRuntime>>({});

  const dragonAnim = useRef<DragonAnim>({
    fireUntil: 0,
    dead: false,
    bank: 0,
    pitch: 0,
    flapSpeed: 7,
  });

  const keys = useRef<Record<string, boolean>>({});
  const prevDragonPos = useRef(DRAGON_START.clone());
  const camReset = useRef(false);

  const sim = useRef({
    dragonHP: DRAGON.maxHP,
    nextDragonAttack: 0,
    nextSpecial: 0,
    over: false,
    hitLightUntil: 0,
    chilledUntil: 0,
    rootedUntil: 0,
    kills: 0,
    clock: 0,
  });

  const tmpVec = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);

  // Keyboard controls
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
      keys.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // Golem crowd-control landing on the dragon
  useEffect(() => {
    const onDebuff = (e: Event) => {
      const kind = (e as CustomEvent<{ kind: string }>).detail?.kind;
      const t = sim.current.clock;
      if (kind === "chill") sim.current.chilledUntil = t + 3;
      if (kind === "entangle") sim.current.rootedUntil = t + 2.5;
    };
    window.addEventListener("dragon-debuff", onDebuff);
    return () => window.removeEventListener("dragon-debuff", onDebuff);
  }, []);

  // Reset when a new battle starts
  useEffect(() => {
    sim.current = {
      dragonHP: DRAGON.maxHP,
      nextDragonAttack: 0,
      nextSpecial: 0,
      over: false,
      hitLightUntil: 0,
      chilledUntil: 0,
      rootedUntil: 0,
      kills: 0,
      clock: 0,
    };
    dragonAnim.current = {
      fireUntil: 0,
      dead: false,
      bank: 0,
      pitch: 0,
      flapSpeed: 7,
    };
    keys.current = {};
    if (dragonGroup.current) {
      dragonGroup.current.position.copy(DRAGON_START);
      dragonGroup.current.rotation.set(0, 0, 0);
    }
    prevDragonPos.current.copy(DRAGON_START);
    camReset.current = true;
  }, [battleId]);

  const api = useMemo<UnitApi>(
    () => ({
      addLog: (text) => battleStore.addLog(text),
      setEnemyHP: (key, hp) => battleStore.setEnemyHP(key, hp),
      isOver: () => sim.current.over,
      dragonHP: () => sim.current.dragonHP,
      damageDragon: (amount, label) => {
        const s = sim.current;
        if (s.over) return;
        s.dragonHP = Math.max(0, s.dragonHP - amount);
        battleStore.addLog(`${label} −${amount} HP (${s.dragonHP} left)`);
        battleStore.patch({ dragonHP: s.dragonHP });
        if (s.dragonHP <= 0) {
          dragonAnim.current.dead = true;
          s.over = true;
          battleStore.addLog("The dragon has fallen!");
          battleStore.patch({ winner: "enemy" });
        }
      },
      onDeath: () => {
        const s = sim.current;
        s.kills += 1;
        const alive = Object.values(registry.current).filter((u) => !u.dead);
        if (alive.length === 0 && !s.over) {
          s.over = true;
          battleStore.addLog("The valley falls silent — every foe is down!");
          battleStore.patch({ winner: "dragon" });
        }
      },
    }),
    [],
  );

  useFrame(({ clock, camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const s = sim.current;
    s.clock = t;
    const dragon = dragonGroup.current;
    if (!dragon) return;

    // Camera follow: keep orbit offset while tracking the dragon
    if (camReset.current) {
      camera.position.set(0, 16, 30);
      controls.current?.target.set(0, 8, 0);
      camReset.current = false;
    }
    tmpVec.copy(dragon.position).sub(prevDragonPos.current);
    camera.position.add(tmpVec);
    prevDragonPos.current.copy(dragon.position);
    if (controls.current) {
      controls.current.target.set(
        dragon.position.x,
        dragon.position.y + 1.5,
        dragon.position.z,
      );
      controls.current.update();
    }

    if (hitLight.current) {
      hitLight.current.intensity = t < s.hitLightUntil ? 30 : 0;
    }

    // Venom Nova ticks on every poisoned enemy
    for (const unit of Object.values(registry.current)) {
      if (unit.dead || t >= unit.poisonedUntil) continue;
      if (t >= (unit.nextPoisonTick ?? 0)) {
        unit.nextPoisonTick = t + 1;
        battleStore.addLog(`Venom burns ${unit.c.name} for 6 damage!`);
        unit.takeDamage(6, t);
      }
    }

    // ---------- Player-controlled dragon (always-forward flight) ----------
    if (!s.over && s.dragonHP > 0) {
      const k = keys.current;
      const rooted = t < s.rootedUntil;
      const chilled = t < s.chilledUntil;
      const speedMul = rooted ? 0 : chilled ? 0.5 : 1;

      const pitch = (k["KeyW"] ? 1 : 0) - (k["KeyS"] ? 1 : 0);
      const yaw = (k["KeyA"] ? 1 : 0) - (k["KeyD"] ? 1 : 0);
      const roll = (k["KeyQ"] ? 1 : 0) - (k["KeyE"] ? 1 : 0);

      dragon.rotateX(pitch * DRAGON.pitchSpeed * delta);
      dragon.rotateY(yaw * DRAGON.yawSpeed * delta);
      dragon.rotateZ(roll * DRAGON.rollSpeed * delta);
      dragon.translateZ(DRAGON.forwardSpeed * speedMul * delta);

      dragon.position.y = THREE.MathUtils.clamp(
        dragon.position.y,
        DRAGON.minAltitude,
        DRAGON.maxAltitude,
      );

      const r = Math.hypot(dragon.position.x, dragon.position.z);
      if (r > ARENA_RADIUS) {
        const scale = ARENA_RADIUS / r;
        dragon.position.x *= scale;
        dragon.position.z *= scale;
      }

      dragonAnim.current.bank = 0;
      dragonAnim.current.pitch = 0;
      dragonAnim.current.flapSpeed =
        7 + Math.abs(pitch) * 4 + Math.abs(roll) * 3;

      // ---- Breath attack (F) — hits every foe in the cone ----
      if (k["KeyF"] && t >= s.nextDragonAttack) {
        s.nextDragonAttack = t + DRAGON.timeBetweenAttacks;
        dragonAnim.current.fireUntil = t + 0.6;
        dragon.getWorldDirection(tmpDir);
        let hits = 0;
        for (const unit of Object.values(registry.current)) {
          if (unit.dead || !unit.group) continue;
          const dist = dragon.position.distanceTo(unit.group.position);
          tmpVec.copy(unit.group.position).sub(dragon.position).normalize();
          if (dist < DRAGON.attackRange && tmpDir.dot(tmpVec) > 0.4) {
            hits += 1;
            s.hitLightUntil = t + 0.25;
            hitLight.current?.position.copy(unit.group.position).setY(2);
            battleStore.addLog(
              `${species.name} ${species.breathVerb} at ${unit.c.name} — ${DRAGON.attackDamage} damage.`,
            );
            unit.takeDamage(DRAGON.attackDamage, t);
          }
        }
        if (hits === 0) battleStore.addLog("Breath attack misses — line up your target!");
      }

      // ---- Signature ability (R) ----
      if (k["KeyR"] && t >= s.nextSpecial) {
        const ab = species.ability;
        const targets = Object.values(registry.current).filter((u) => {
          if (u.dead || !u.group) return false;
          const d = dragon.position.distanceTo(u.group.position);
          return ab.kind === "void" ? d < 40 : d < DRAGON.specialRange;
        });
        if (targets.length === 0) {
          battleStore.addLog(`${ab.name} fizzles — nothing in range!`);
          s.nextSpecial = t + 1;
        } else {
          s.nextSpecial = t + ab.cooldown;
          dragonAnim.current.fireUntil = t + 0.8;
          battleStore.addLog(
            `${species.name} unleashes ${ab.name} on ${targets.length} foe${targets.length > 1 ? "s" : ""}!`,
          );
          for (const unit of targets) {
            if (ab.kind === "glacial") unit.frozenUntil = t + 3;
            if (ab.kind === "venom") {
              unit.poisonedUntil = t + 6;
              unit.nextPoisonTick = t + 1;
            }
            s.hitLightUntil = t + 0.3;
            unit.takeDamage(ab.damage, t);
          }
        }
      }
    }

    // Dead dragon falls to the ground
    if (dragonAnim.current.dead && dragon.position.y > 0) {
      dragon.position.y = Math.max(0, dragon.position.y - 6 * delta);
    }
  });

  return (
    <>
      <Sky sunPosition={[40, 12, -60]} turbidity={7} rayleigh={2.2} />
      <fog attach="fog" args={["#5d6a7d", 70, 190]} />

      <ambientLight intensity={0.65} />
      <hemisphereLight args={["#9fb6d4", "#39301f", 0.7]} />
      <directionalLight
        position={[40, 50, 20]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-camera-far={220}
      />
      <pointLight ref={hitLight} intensity={0} color="#ff4d4d" distance={14} decay={2} />
      <Stars radius={200} depth={60} count={1200} factor={5} fade speed={0.4} />

      {/* Mountain valley map */}
      <MountainTerrain />

      {/* Player dragon */}
      <group ref={dragonGroup} position={DRAGON_START}>
        <DragonModel anim={dragonAnim} species={species} />
      </group>

      {/* Golems + wild beasts */}
      {combatants.map((c) => (
        <EnemyUnit
          key={c.key}
          c={c}
          battleId={battleId}
          dragonRef={dragonGroup}
          registry={registry}
          api={api}
        />
      ))}

      <OrbitControls
        ref={controls}
        target={[0, 8, 0]}
        enablePan={false}
        minDistance={8}
        maxDistance={55}
        maxPolarAngle={Math.PI / 2.05}
      />
    </>
  );
}
