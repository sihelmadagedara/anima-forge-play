import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BeastSpecies } from "@/lib/beasts";

export type BeastAnim = {
  attackUntil: number;
  dead: boolean;
  /** Ability flourish (howl / charge / dive / slam) until this clock time */
  specialUntil: number;
};

export function BeastModel({
  anim,
  beast,
}: {
  anim: React.RefObject<BeastAnim>;
  beast: BeastSpecies;
}) {
  const C = beast.colors;
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const leftWing = useRef<THREE.Group>(null);
  const rightWing = useRef<THREE.Group>(null);
  const legs = useRef<THREE.Group>(null);
  const deathProgress = useRef(0);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const a = anim.current;
    if (!a) return;

    const special = t < a.specialUntil;
    const lunging = t < a.attackUntil;

    // Wings for the hawk, trotting bob for ground beasts
    if (beast.flying) {
      const flap = Math.sin(t * 12) * 0.7;
      if (leftWing.current) leftWing.current.rotation.z = 0.2 + flap;
      if (rightWing.current) rightWing.current.rotation.z = -0.2 - flap;
    } else if (legs.current && !a.dead) {
      legs.current.rotation.x = Math.sin(t * 9) * 0.25;
    }

    if (root.current && !a.dead) {
      root.current.position.y = Math.abs(Math.sin(t * 6)) * 0.06;
      // Howl / crush rear-up, gore charge lean-in
      const lean = special ? (beast.ability.kind === "gore" ? 0.35 : -0.4) : 0;
      root.current.rotation.x = THREE.MathUtils.lerp(
        root.current.rotation.x,
        lean,
        1 - Math.exp(-8 * delta),
      );
    }

    if (head.current && !a.dead) {
      head.current.rotation.x = lunging ? -0.5 : Math.sin(t * 3) * 0.08;
    }

    // Death: roll onto its side
    if (a.dead && root.current && deathProgress.current < 1) {
      deathProgress.current = Math.min(1, deathProgress.current + delta * 1.8);
      const p = deathProgress.current;
      root.current.rotation.z = (p * Math.PI) / 2;
      root.current.position.y = -p * 0.35;
    }
  });

  const bodyLen = beast.id === "bear" ? 1.7 : beast.flying ? 1.1 : 1.5;
  const bodyH = beast.id === "bear" ? 1 : 0.7;

  return (
    <group ref={root}>
      {/* Body (front = +Z) */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <boxGeometry args={[bodyH, bodyH, bodyLen]} />
        <meshStandardMaterial color={C.fur} roughness={0.85} />
      </mesh>

      {/* Head + snout */}
      <group ref={head} position={[0, 1.05, bodyLen / 2 + 0.1]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.45, 0.5]} />
          <meshStandardMaterial color={C.furDark} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.06, 0.35]}>
          <boxGeometry args={[0.26, 0.24, 0.35]} />
          <meshStandardMaterial color={C.furDark} roughness={0.85} />
        </mesh>
        {/* Eyes */}
        <mesh position={[0.14, 0.1, 0.26]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial
            color={C.eye}
            emissive={C.eyeEmissive}
            emissiveIntensity={2.2}
          />
        </mesh>
        <mesh position={[-0.14, 0.1, 0.26]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial
            color={C.eye}
            emissive={C.eyeEmissive}
            emissiveIntensity={2.2}
          />
        </mesh>
        {/* Tusks (boar) / ears */}
        {beast.id === "boar" ? (
          <>
            <mesh position={[0.16, -0.12, 0.42]} rotation={[-0.5, 0, 0.2]}>
              <coneGeometry args={[0.05, 0.32, 6]} />
              <meshStandardMaterial color="#f1e6cf" roughness={0.4} />
            </mesh>
            <mesh position={[-0.16, -0.12, 0.42]} rotation={[-0.5, 0, -0.2]}>
              <coneGeometry args={[0.05, 0.32, 6]} />
              <meshStandardMaterial color="#f1e6cf" roughness={0.4} />
            </mesh>
          </>
        ) : beast.flying ? (
          <mesh position={[0, -0.02, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.1, 0.3, 6]} />
            <meshStandardMaterial color="#f5c542" roughness={0.5} />
          </mesh>
        ) : (
          <>
            <mesh position={[0.16, 0.3, -0.05]} rotation={[-0.2, 0, 0.3]}>
              <coneGeometry args={[0.09, 0.26, 5]} />
              <meshStandardMaterial color={C.furDark} roughness={0.9} />
            </mesh>
            <mesh position={[-0.16, 0.3, -0.05]} rotation={[-0.2, 0, -0.3]}>
              <coneGeometry args={[0.09, 0.26, 5]} />
              <meshStandardMaterial color={C.furDark} roughness={0.9} />
            </mesh>
          </>
        )}
      </group>

      {beast.flying ? (
        <>
          <group position={[0.3, 1.05, 0]} ref={leftWing}>
            <mesh position={[0.8, 0, -0.1]} castShadow>
              <boxGeometry args={[1.6, 0.05, 0.9]} />
              <meshStandardMaterial
                color={C.furDark}
                roughness={0.8}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
          <group position={[-0.3, 1.05, 0]} ref={rightWing}>
            <mesh position={[-0.8, 0, -0.1]} castShadow>
              <boxGeometry args={[1.6, 0.05, 0.9]} />
              <meshStandardMaterial
                color={C.furDark}
                roughness={0.8}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        </>
      ) : (
        <group ref={legs}>
          {(
            [
              [0.26, 0.3, bodyLen / 2 - 0.2],
              [-0.26, 0.3, bodyLen / 2 - 0.2],
              [0.26, 0.3, -bodyLen / 2 + 0.2],
              [-0.26, 0.3, -bodyLen / 2 + 0.2],
            ] as [number, number, number][]
          ).map((p, i) => (
            <mesh key={i} position={p} castShadow>
              <boxGeometry args={[0.18, 0.65, 0.18]} />
              <meshStandardMaterial color={C.furDark} roughness={0.9} />
            </mesh>
          ))}
        </group>
      )}

      {/* Tail */}
      <mesh
        position={[0, 1, -bodyLen / 2 - 0.2]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <coneGeometry args={[0.12, 0.6, 6]} />
        <meshStandardMaterial color={C.furDark} roughness={0.9} />
      </mesh>
    </group>
  );
}
