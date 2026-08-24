import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GolemSpecies } from "@/lib/golems";

export type EnemyAnim = {
  attackUntil: number;
  dead: boolean;
  /** Frozen by Glacial Prison until this clock time */
  frozenUntil: number;
  /** Poisoned by Venom Nova until this clock time */
  poisonedUntil: number;
};

export function EnemyModel({
  anim,
  golem,
}: {
  anim: React.RefObject<EnemyAnim>;
  golem: GolemSpecies;
}) {
  const G = golem.colors;
  const root = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const iceBlock = useRef<THREE.Mesh>(null);
  const poisonLight = useRef<THREE.PointLight>(null);
  const deathProgress = useRef(0);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const a = anim.current;
    if (!a) return;

    const frozen = t < a.frozenUntil && !a.dead;
    const poisoned = t < a.poisonedUntil && !a.dead;

    // Glacial Prison ice block
    if (iceBlock.current) iceBlock.current.visible = frozen;
    // Venom Nova glow
    if (poisonLight.current) {
      poisonLight.current.intensity = poisoned
        ? 6 + Math.sin(t * 10) * 2
        : 0;
    }

    // Attack swing: raise then slam the right arm
    if (rightArm.current) {
      const timeSince = a.attackUntil - t;
      if (timeSince > 0 && timeSince < 0.5) {
        const phase = 1 - timeSince / 0.5;
        rightArm.current.rotation.x =
          phase < 0.5 ? -phase * 2 * 1.8 : -(1 - phase) * 2 * 1.8;
      } else {
        rightArm.current.rotation.x = frozen
          ? 0
          : Math.sin(t * 1.8) * 0.12;
      }
    }

    // Idle breathing sway (frozen golems don't breathe)
    if (root.current && !a.dead) {
      root.current.position.y = frozen
        ? 0
        : Math.abs(Math.sin(t * 1.8)) * 0.05;
    }

    // Death: crumble forward
    if (a.dead && root.current && deathProgress.current < 1) {
      deathProgress.current = Math.min(1, deathProgress.current + delta * 1.4);
      const p = deathProgress.current;
      root.current.rotation.x = (p * Math.PI) / 2.4;
      root.current.position.y = -p * 0.9;
    }
  });

  return (
    <group ref={root}>
      {/* Torso */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[1.5, 1.5, 1]} />
        <meshStandardMaterial color={G.stone} roughness={0.95} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 2.6, 0]} castShadow>
        <boxGeometry args={[0.8, 0.7, 0.8]} />
        <meshStandardMaterial color={G.stoneDark} roughness={0.95} />
      </mesh>
      {/* Glowing eyes */}
      <mesh position={[0.18, 2.65, 0.41]}>
        <boxGeometry args={[0.12, 0.08, 0.05]} />
        <meshStandardMaterial
          color={G.eye}
          emissive={G.eyeEmissive}
          emissiveIntensity={3}
        />
      </mesh>
      <mesh position={[-0.18, 2.65, 0.41]}>
        <boxGeometry args={[0.12, 0.08, 0.05]} />
        <meshStandardMaterial
          color={G.eye}
          emissive={G.eyeEmissive}
          emissiveIntensity={3}
        />
      </mesh>
      {/* Left arm */}
      <group position={[0.95, 2.05, 0]}>
        <mesh position={[0, -0.65, 0]} castShadow>
          <boxGeometry args={[0.45, 1.4, 0.45]} />
          <meshStandardMaterial color={G.stoneDark} roughness={0.95} />
        </mesh>
      </group>
      {/* Right arm (attacks) — front = +Z */}
      <group position={[-0.95, 2.05, 0]} ref={rightArm}>
        <mesh position={[0, -0.65, 0]} castShadow>
          <boxGeometry args={[0.5, 1.5, 0.5]} />
          <meshStandardMaterial color={G.stoneDark} roughness={0.95} />
        </mesh>
        <mesh position={[0, -1.45, 0]} castShadow>
          <boxGeometry args={[0.6, 0.5, 0.6]} />
          <meshStandardMaterial color={G.stone} roughness={0.9} />
        </mesh>
      </group>
      {/* Legs */}
      <mesh position={[0.4, 0.4, 0]} castShadow>
        <boxGeometry args={[0.5, 0.9, 0.55]} />
        <meshStandardMaterial color={G.stoneDark} roughness={0.95} />
      </mesh>
      <mesh position={[-0.4, 0.4, 0]} castShadow>
        <boxGeometry args={[0.5, 0.9, 0.55]} />
        <meshStandardMaterial color={G.stoneDark} roughness={0.95} />
      </mesh>

      {/* Glacial Prison — ice block encasing the golem */}
      <mesh ref={iceBlock} visible={false} position={[0, 1.6, 0]}>
        <boxGeometry args={[2.3, 3.8, 1.9]} />
        <meshStandardMaterial
          color="#9adcff"
          transparent
          opacity={0.35}
          roughness={0.15}
        />
      </mesh>
      {/* Venom Nova — sickly green glow */}
      <pointLight
        ref={poisonLight}
        position={[0, 2, 0]}
        color="#4ade80"
        intensity={0}
        distance={6}
        decay={2}
      />
    </group>
  );
}
