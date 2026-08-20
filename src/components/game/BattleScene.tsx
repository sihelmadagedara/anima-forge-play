import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import { DragonModel, type DragonAnim } from "./DragonModel";
import { EnemyModel, type EnemyAnim } from "./EnemyModel";
import { battleStore, useBattleStore } from "@/lib/battle-store";

// ---- Ported from DragonController.cs ----
const DRAGON = {
  moveSpeed: 5,
  attackRange: 3,
  attackDamage: 20,
  timeBetweenAttacks: 1.5,
  maxHP: 200,
};
// Enemy (Stone Golem) stats
const ENEMY = {
  moveSpeed: 3.2,
  attackRange: 2.6,
  attackDamage: 12,
  timeBetweenAttacks: 2,
  maxHP: 150,
};

const DRAGON_START = new THREE.Vector3(-8, 0, 0);
const ENEMY_START = new THREE.Vector3(8, 0, 0);

export function BattleScene() {
  const { battleId } = useBattleStore();

  const dragonGroup = useRef<THREE.Group>(null);
  const enemyGroup = useRef<THREE.Group>(null);
  const hitLight = useRef<THREE.PointLight>(null);

  const dragonAnim = useRef<DragonAnim>({ fireUntil: 0, dead: false });
  const enemyAnim = useRef<EnemyAnim>({ attackUntil: 0, dead: false });

  const sim = useRef({
    dragonHP: DRAGON.maxHP,
    enemyHP: ENEMY.maxHP,
    nextDragonAttack: 0,
    nextEnemyAttack: 0,
    over: false,
    hitLightUntil: 0,
  });

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Reset the battle when the user hits "Restart"
  useEffect(() => {
    sim.current = {
      dragonHP: DRAGON.maxHP,
      enemyHP: ENEMY.maxHP,
      nextDragonAttack: 0,
      nextEnemyAttack: 0,
      over: false,
      hitLightUntil: 0,
    };
    dragonAnim.current = { fireUntil: 0, dead: false };
    enemyAnim.current = { attackUntil: 0, dead: false };
    if (dragonGroup.current) {
      dragonGroup.current.position.copy(DRAGON_START);
      dragonGroup.current.rotation.set(0, Math.PI / 2, 0);
    }
    if (enemyGroup.current) {
      enemyGroup.current.position.copy(ENEMY_START);
      enemyGroup.current.rotation.set(0, -Math.PI / 2, 0);
    }
  }, [battleId]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const s = sim.current;
    const dragon = dragonGroup.current;
    const enemy = enemyGroup.current;
    if (!dragon || !enemy) return;

    // Hit flash light decay
    if (hitLight.current) {
      hitLight.current.intensity = t < s.hitLightUntil ? 25 : 0;
    }

    if (s.over) return;

    const distance = dragon.position.distanceTo(enemy.position);

    // ---------- Dragon AI (ported Update loop) ----------
    if (s.dragonHP > 0 && s.enemyHP > 0) {
      if (distance > DRAGON.attackRange) {
        // MoveTowardsEnemy(): slerp rotation toward target, move forward
        dummy.position.copy(dragon.position);
        dummy.lookAt(enemy.position.x, dragon.position.y, enemy.position.z);
        dragon.quaternion.slerp(dummy.quaternion, 1 - Math.exp(-5 * delta));
        dragon.translateZ(DRAGON.moveSpeed * delta);
      } else if (t >= s.nextDragonAttack) {
        // AttackEnemy()
        s.enemyHP = Math.max(0, s.enemyHP - DRAGON.attackDamage);
        s.nextDragonAttack = t + DRAGON.timeBetweenAttacks;
        dragonAnim.current.fireUntil = t + 0.6;
        s.hitLightUntil = t + 0.25;
        if (hitLight.current) hitLight.current.position.copy(enemy.position).y = 2;
        battleStore.addLog(
          `Dragon breathes fire! Dealt ${DRAGON.attackDamage} damage.`,
        );
        battleStore.patch({ enemyHP: s.enemyHP });
        if (s.enemyHP <= 0) {
          enemyAnim.current.dead = true;
          s.over = true;
          battleStore.addLog("The Stone Golem crumbles to rubble!");
          battleStore.patch({ winner: "dragon" });
        }
      }
    }

    // ---------- Enemy AI ----------
    if (s.enemyHP > 0 && s.dragonHP > 0) {
      if (distance > ENEMY.attackRange) {
        dummy.position.copy(enemy.position);
        dummy.lookAt(dragon.position.x, enemy.position.y, dragon.position.z);
        enemy.quaternion.slerp(dummy.quaternion, 1 - Math.exp(-4 * delta));
        enemy.translateZ(ENEMY.moveSpeed * delta);
      } else if (t >= s.nextEnemyAttack) {
        s.dragonHP = Math.max(0, s.dragonHP - ENEMY.attackDamage);
        s.nextEnemyAttack = t + ENEMY.timeBetweenAttacks;
        enemyAnim.current.attackUntil = t + 0.5;
        battleStore.addLog(
          `Golem smashes! Dragon took ${ENEMY.attackDamage} damage! (HP: ${s.dragonHP})`,
        );
        battleStore.patch({ dragonHP: s.dragonHP });
        if (s.dragonHP <= 0) {
          dragonAnim.current.dead = true;
          s.over = true;
          battleStore.addLog("Dragon has been defeated!");
          battleStore.patch({ winner: "enemy" });
        }
      }
    }
  });

  return (
    <>
      <color attach="background" args={["#0b0e1a"]} />
      <fog attach="fog" args={["#0b0e1a", 25, 60]} />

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
        <DragonModel anim={dragonAnim} />
      </group>
      <group ref={enemyGroup} position={ENEMY_START} rotation={[0, -Math.PI / 2, 0]}>
        <EnemyModel anim={enemyAnim} />
      </group>

      <OrbitControls
        target={[0, 1.5, 0]}
        enablePan={false}
        minDistance={8}
        maxDistance={30}
        maxPolarAngle={Math.PI / 2.1}
      />
    </>
  );
}
