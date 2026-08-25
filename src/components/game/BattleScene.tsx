import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { DragonModel, type DragonAnim } from "./DragonModel";
import { EnemyModel, type EnemyAnim } from "./EnemyModel";
import { battleStore, useBattleStore } from "@/lib/battle-store";
import { getDragon } from "@/lib/dragons";
import { getGolem } from "@/lib/golems";

// ---- Dragon flight model (ported from DragonFlightController.cs) ----
const DRAGON = {
  forwardSpeed: 12, // always auto-flies forward
  pitchSpeed: 1.6, // W/S — dive / climb (rad/s)
  yawSpeed: 1.1, // A/D — turn left / right (rad/s)
  rollSpeed: 1.8, // Q/E — bank / roll (rad/s)
  attackRange: 8,
  attackDamage: 20,
  timeBetweenAttacks: 1.5,
  maxHP: 200,
  maxAltitude: 14,
  minAltitude: 0.4,
  specialRange: 10,
};
// Shared enemy timings (per-golem stats live in src/lib/golems.ts)
const ENEMY = {
  attackRange: 2.6,
  timeBetweenAttacks: 2,
  rockCooldown: 3,
};

const DRAGON_START = new THREE.Vector3(-8, 0, 0);
const ENEMY_START = new THREE.Vector3(8, 0, 0);
const ARENA_RADIUS = 30;

export function BattleScene() {
  const { battleId, speciesId, golemId } = useBattleStore();
  const species = getDragon(speciesId);
  const golem = getGolem(golemId);

  const dragonGroup = useRef<THREE.Group>(null);
  const enemyGroup = useRef<THREE.Group>(null);
  const hitLight = useRef<THREE.PointLight>(null);
  const rockMesh = useRef<THREE.Mesh>(null);
  const controls = useRef<OrbitControlsImpl>(null);

  const dragonAnim = useRef<DragonAnim>({
    fireUntil: 0,
    dead: false,
    bank: 0,
    pitch: 0,
    flapSpeed: 7,
  });
  const enemyAnim = useRef<EnemyAnim>({
    attackUntil: 0,
    dead: false,
    frozenUntil: 0,
    poisonedUntil: 0,
  });

  const keys = useRef<Record<string, boolean>>({});
  const prevDragonPos = useRef(DRAGON_START.clone());
  const camReset = useRef(false);

  const sim = useRef({
    dragonHP: DRAGON.maxHP,
    enemyHP: golem.maxHP,
    nextDragonAttack: 0,
    nextEnemyAttack: 0,
    nextRockThrow: 0,
    nextSpecial: 0,
    over: false,
    hitLightUntil: 0,
    rockActive: false,
    rockPos: new THREE.Vector3(),
    rockVel: new THREE.Vector3(),
    // Golem debuffs applied to the dragon
    chilledUntil: 0,
    rootedUntil: 0,
    // Dragon debuffs applied to the golem
    poisonTicksLeft: 0,
    nextPoisonTick: 0,
    specialFxUntil: 0,
  });

  const dummy = useMemo(() => new THREE.Object3D(), []);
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

  // Reset the battle when the user hits "Restart" or swaps a combatant
  useEffect(() => {
    sim.current = {
      dragonHP: DRAGON.maxHP,
      enemyHP: golem.maxHP,
      nextDragonAttack: 0,
      nextEnemyAttack: 0,
      nextRockThrow: 0,
      nextSpecial: 0,
      over: false,
      hitLightUntil: 0,
      rockActive: false,
      rockPos: new THREE.Vector3(),
      rockVel: new THREE.Vector3(),
      chilledUntil: 0,
      rootedUntil: 0,
      poisonTicksLeft: 0,
      nextPoisonTick: 0,
      specialFxUntil: 0,
    };
    dragonAnim.current = { fireUntil: 0, dead: false, bank: 0, pitch: 0, flapSpeed: 7 };
    enemyAnim.current = {
      attackUntil: 0,
      dead: false,
      frozenUntil: 0,
      poisonedUntil: 0,
    };
    keys.current = {};
    if (dragonGroup.current) {
      dragonGroup.current.position.copy(DRAGON_START);
      dragonGroup.current.rotation.set(0, Math.PI / 2, 0);
    }
    if (enemyGroup.current) {
      enemyGroup.current.position.copy(ENEMY_START);
      enemyGroup.current.rotation.set(0, -Math.PI / 2, 0);
    }
    prevDragonPos.current.copy(DRAGON_START);
    camReset.current = true;
  }, [battleId, golem.maxHP]);

  function damageEnemy(amount: number, t: number, atPos: THREE.Vector3) {
    const s = sim.current;
    s.enemyHP = Math.max(0, s.enemyHP - amount);
    s.hitLightUntil = t + 0.25;
    if (hitLight.current) hitLight.current.position.copy(atPos).setY(2);
    battleStore.patch({ enemyHP: s.enemyHP });
    if (s.enemyHP <= 0) {
      enemyAnim.current.dead = true;
      s.over = true;
      battleStore.addLog(`${golem.name} the ${golem.title} ${golem.defeatText}!`);
      battleStore.patch({ winner: "dragon" });
    }
  }

  function damageDragon(amount: number, label: string) {
    const s = sim.current;
    s.dragonHP = Math.max(0, s.dragonHP - amount);
    battleStore.addLog(
      `${label} ${species.name} took ${amount} damage! (HP: ${s.dragonHP})`,
    );
    battleStore.patch({ dragonHP: s.dragonHP });
    if (s.dragonHP <= 0) {
      dragonAnim.current.dead = true;
      s.over = true;
      battleStore.addLog(`${species.name} has been defeated!`);
      battleStore.patch({ winner: "enemy" });
    }
  }

  useFrame(({ clock, camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const s = sim.current;
    const dragon = dragonGroup.current;
    const enemy = enemyGroup.current;
    if (!dragon || !enemy) return;

    // Camera follow: keep orbit offset while tracking the dragon
    if (camReset.current) {
      camera.position.set(0, 9, 21);
      controls.current?.target.set(0, 1.5, 0);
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

    // Hit flash light decay
    if (hitLight.current) {
      hitLight.current.intensity = t < s.hitLightUntil ? 25 : 0;
    }

    // ---------- Venom Nova damage-over-time ----------
    if (s.poisonTicksLeft > 0 && !s.over && t >= s.nextPoisonTick) {
      s.nextPoisonTick = t + 1;
      s.poisonTicksLeft -= 1;
      battleStore.addLog(`Venom burns ${golem.name} for 6 damage!`);
      damageEnemy(6, t, enemy.position);
    }

    // ---------- Player-controlled dragon (always-forward flight) ----------
    if (!s.over && s.dragonHP > 0) {
      const k = keys.current;
      const chilled = t < s.chilledUntil;
      const rooted = t < s.rootedUntil;
      const speedMul = rooted ? 0 : chilled ? 0.5 : 1;

      const pitch = (k["KeyW"] ? 1 : 0) - (k["KeyS"] ? 1 : 0);
      const yaw = (k["KeyA"] ? 1 : 0) - (k["KeyD"] ? 1 : 0);
      const roll = (k["KeyQ"] ? 1 : 0) - (k["KeyE"] ? 1 : 0);

      // Steer like the Unity controller: Rotate(pitch, yaw, roll)...
      dragon.rotateX(pitch * DRAGON.pitchSpeed * delta);
      dragon.rotateY(yaw * DRAGON.yawSpeed * delta);
      dragon.rotateZ(roll * DRAGON.rollSpeed * delta);
      // ...then always move forward (like a bird in flight)
      dragon.translateZ(DRAGON.forwardSpeed * speedMul * delta);

      dragon.position.y = THREE.MathUtils.clamp(
        dragon.position.y,
        DRAGON.minAltitude,
        DRAGON.maxAltitude,
      );

      // Keep the dragon inside the arena
      const r = Math.hypot(dragon.position.x, dragon.position.z);
      if (r > ARENA_RADIUS) {
        const scale = ARENA_RADIUS / r;
        dragon.position.x *= scale;
        dragon.position.z *= scale;
      }

      // Animation params (wings pump harder while maneuvering)
      dragonAnim.current.bank = 0;
      dragonAnim.current.pitch = 0;
      dragonAnim.current.flapSpeed =
        7 + Math.abs(pitch) * 4 + Math.abs(roll) * 3;

      // Fire breath attack (F key)
      if (k["KeyF"] && t >= s.nextDragonAttack && s.enemyHP > 0) {
        s.nextDragonAttack = t + DRAGON.timeBetweenAttacks;
        dragonAnim.current.fireUntil = t + 0.6;

        const dist = dragon.position.distanceTo(enemy.position);
        dragon.getWorldDirection(tmpDir);
        tmpVec.copy(enemy.position).sub(dragon.position).normalize();
        if (dist < DRAGON.attackRange && tmpDir.dot(tmpVec) > 0.35) {
          battleStore.addLog(
            `${species.name} ${species.breathVerb}! Dealt ${DRAGON.attackDamage} damage.`,
          );
          damageEnemy(DRAGON.attackDamage, t, enemy.position);
        } else {
          battleStore.addLog("Breath attack misses — get closer and aim!");
        }
      }

      // ---------- Signature ability (R key) ----------
      if (k["KeyR"] && t >= s.nextSpecial && s.enemyHP > 0) {
        const ab = species.ability;
        const dist = dragon.position.distanceTo(enemy.position);
        const inRange = ab.kind === "void" || dist < DRAGON.specialRange;
        if (!inRange) {
          battleStore.addLog(`${ab.name} fizzles — the golem is too far away!`);
          s.nextSpecial = t + 1;
        } else {
          s.nextSpecial = t + ab.cooldown;
          s.specialFxUntil = t + 0.7;
          dragonAnim.current.fireUntil = t + 0.8;
          battleStore.patch({
            specialCooldownEnd: Date.now() + ab.cooldown * 1000,
          });
          battleStore.addLog(`${species.name} unleashes ${ab.name}!`);

          if (ab.kind === "glacial") {
            enemyAnim.current.frozenUntil = t + 3;
            battleStore.addLog(`${golem.name} is frozen solid for 3 seconds!`);
          }
          if (ab.kind === "venom") {
            enemyAnim.current.poisonedUntil = t + 6;
            s.poisonTicksLeft = 6;
            s.nextPoisonTick = t + 1;
            battleStore.addLog(`${golem.name} is wracked with venom!`);
          }
          damageEnemy(ab.damage, t, enemy.position);
        }
      }
    }

    // Dead dragon falls to the ground
    if (dragonAnim.current.dead && dragon.position.y > 0) {
      dragon.position.y = Math.max(0, dragon.position.y - 4 * delta);
    }

    // ---------- Enemy AI ----------
    const frozen = t < enemyAnim.current.frozenUntil;
    if (!s.over && s.enemyHP > 0 && s.dragonHP > 0 && !frozen) {
      const dist = dragon.position.distanceTo(enemy.position);
      const airborne = dragon.position.y > 3;

      // Always shuffle toward the dragon's ground position
      dummy.position.copy(enemy.position);
      dummy.lookAt(dragon.position.x, enemy.position.y, dragon.position.z);
      enemy.quaternion.slerp(dummy.quaternion, 1 - Math.exp(-4 * delta));

      const groundDist = Math.hypot(
        dragon.position.x - enemy.position.x,
        dragon.position.z - enemy.position.z,
      );

      if (!airborne) {
        if (dist > ENEMY.attackRange) {
          enemy.translateZ(golem.moveSpeed * delta);
        } else if (t >= s.nextEnemyAttack) {
          s.nextEnemyAttack = t + ENEMY.timeBetweenAttacks;
          enemyAnim.current.attackUntil = t + 0.5;
          damageDragon(golem.attackDamage, `${golem.name} smashes!`);
        }
      } else {
        // Dragon is flying — golem moves underneath and uses its ranged ability
        if (groundDist > 2) enemy.translateZ(golem.moveSpeed * delta);
        if (t >= s.nextRockThrow && !s.rockActive) {
          s.nextRockThrow = t + ENEMY.rockCooldown;
          s.rockActive = true;
          s.rockPos.copy(enemy.position).setY(enemy.position.y + 2.5);
          s.rockVel
            .copy(dragon.position)
            .setY(dragon.position.y + 1)
            .sub(s.rockPos)
            .normalize()
            .multiplyScalar(14);
          battleStore.addLog(`${golem.name} ${golem.rockVerb}!`);
        }
      }
    }

    // ---------- Golem projectile (boulder / ice shard / thorn vine) ----------
    if (s.rockActive) {
      s.rockPos.addScaledVector(s.rockVel, delta);
      if (rockMesh.current) {
        rockMesh.current.visible = true;
        rockMesh.current.position.copy(s.rockPos);
        rockMesh.current.rotation.x += delta * 8;
        rockMesh.current.rotation.y += delta * 6;
      }
      tmpVec.copy(dragon.position).setY(dragon.position.y + 1);
      if (s.rockPos.distanceTo(tmpVec) < 1.4 && s.dragonHP > 0) {
        s.rockActive = false;
        // Golem signature effect on hit
        if (golem.ability.kind === "chill") {
          s.chilledUntil = t + 3;
          battleStore.addLog(
            `${golem.ability.name}! ${species.name} is chilled — half speed for 3s.`,
          );
        } else if (golem.ability.kind === "entangle") {
          s.rootedUntil = t + 2.5;
          battleStore.addLog(
            `${golem.ability.name}! ${species.name} is rooted for 2.5s.`,
          );
        }
        damageDragon(golem.rockDamage, `${golem.rockName} hits!`);
      } else if (s.rockPos.y < 0 || s.rockPos.length() > 60) {
        s.rockActive = false;
      }
      if (!s.rockActive && rockMesh.current) rockMesh.current.visible = false;
    }
  });

  return (
    <>
      <color attach="background" args={["#0b0e1a"]} />
      <fog attach="fog" args={["#0b0e1a", 30, 75]} />

      <ambientLight intensity={0.7} />
      <hemisphereLight args={["#3d4a7a", "#1c1712", 0.6]} />
      <directionalLight
        position={[10, 14, 8]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      <pointLight position={[-6, 4, -6]} intensity={8} color="#3b4a8f" />
      <pointLight ref={hitLight} intensity={0} color="#ff4d4d" distance={10} decay={2} />

      <Stars radius={80} depth={40} count={2500} factor={4} fade speed={0.5} />

      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#1c1712" roughness={1} />
      </mesh>
      <gridHelper args={[80, 40, "#2e2620", "#241e18"]} position={[0, 0.01, 0]} />

      {/* Scattered rocks */}
      {(
        [
          [-12, 0.5, -6, 1.2],
          [11, 0.4, 5, 0.9],
          [5, 0.6, -11, 1.4],
          [-7, 0.3, 9, 0.7],
          [14, 0.5, -8, 1.1],
        ] as [number, number, number, number][]
      ).map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <dodecahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color="#3a332c" roughness={1} />
        </mesh>
      ))}

      {/* Combatants */}
      <group ref={dragonGroup} position={DRAGON_START} rotation={[0, Math.PI / 2, 0]}>
        <DragonModel anim={dragonAnim} species={species} />
      </group>
      <group ref={enemyGroup} position={ENEMY_START} rotation={[0, -Math.PI / 2, 0]}>
        <EnemyModel anim={enemyAnim} golem={golem} />
      </group>

      {/* Golem projectile */}
      <mesh ref={rockMesh} visible={false} castShadow>
        <dodecahedronGeometry args={[0.4, 0]} />
        <meshStandardMaterial color={golem.colors.rock} roughness={1} />
      </mesh>

      <OrbitControls
        ref={controls}
        target={[0, 1.5, 0]}
        enablePan={false}
        minDistance={6}
        maxDistance={30}
        maxPolarAngle={Math.PI / 2.05}
      />
    </>
  );
}
