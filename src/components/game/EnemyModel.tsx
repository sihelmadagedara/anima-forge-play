import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type EnemyAnim = {
  attackUntil: number;
  dead: boolean;
};

const STONE = "#6b7280";
const STONE_DARK = "#4b5563";

export function EnemyModel({ anim }: { anim: React.RefObject<EnemyAnim> }) {
  const root = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const deathProgress = useRef(0);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const a = anim.current;
    if (!a) return;

    // Attack swing: raise then slam the right arm
    if (rightArm.current) {
      const timeSince = a.attackUntil - t;
      if (timeSince > 0 && timeSince < 0.5) {
        const phase = 1 - timeSince / 0.5;
        rightArm.current.rotation.x =
          phase < 0.5 ? -phase * 2 * 1.8 : -(1 - phase) * 2 * 1.8;
      } else {
        rightArm.current.rotation.x = Math.sin(t * 1.8) * 0.12;
      }
    }

    // Idle breathing sway
    if (root.current && !a.dead) {
      root.current.position.y = Math.abs(Math.sin(t * 1.8)) * 0.05;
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
        <meshStandardMaterial color={STONE} roughness={0.95} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 2.6, 0]} castShadow>
        <boxGeometry args={[0.8, 0.7, 0.8]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.95} />
      </mesh>
      {/* Glowing eyes */}
      <mesh position={[0.18, 2.65, 0.41]}>
        <boxGeometry args={[0.12, 0.08, 0.05]} />
        <meshStandardMaterial
          color="#7dd3fc"
          emissive="#38bdf8"
          emissiveIntensity={3}
        />
      </mesh>
      <mesh position={[-0.18, 2.65, 0.41]}>
        <boxGeometry args={[0.12, 0.08, 0.05]} />
        <meshStandardMaterial
          color="#7dd3fc"
          emissive="#38bdf8"
          emissiveIntensity={3}
        />
      </mesh>
      {/* Left arm */}
      <group position={[0.95, 2.05, 0]}>
        <mesh position={[0, -0.65, 0]} castShadow>
          <boxGeometry args={[0.45, 1.4, 0.45]} />
          <meshStandardMaterial color={STONE_DARK} roughness={0.95} />
        </mesh>
      </group>
      {/* Right arm (attacks) — front = +Z */}
      <group position={[-0.95, 2.05, 0]} ref={rightArm}>
        <mesh position={[0, -0.65, 0]} castShadow>
          <boxGeometry args={[0.5, 1.5, 0.5]} />
          <meshStandardMaterial color={STONE_DARK} roughness={0.95} />
        </mesh>
        <mesh position={[0, -1.45, 0]} castShadow>
          <boxGeometry args={[0.6, 0.5, 0.6]} />
          <meshStandardMaterial color={STONE} roughness={0.9} />
        </mesh>
      </group>
      {/* Legs */}
      <mesh position={[0.4, 0.4, 0]} castShadow>
        <boxGeometry args={[0.5, 0.9, 0.55]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.95} />
      </mesh>
      <mesh position={[-0.4, 0.4, 0]} castShadow>
        <boxGeometry args={[0.5, 0.9, 0.55]} />
        <meshStandardMaterial color={STONE_DARK} roughness={0.95} />
      </mesh>
    </group>
  );
}
