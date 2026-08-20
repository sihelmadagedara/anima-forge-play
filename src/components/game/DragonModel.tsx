import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type DragonAnim = {
  fireUntil: number;
  dead: boolean;
  bank: number;
  pitch: number;
  flapSpeed: number;
};

const BODY = "#8c2f1b";
const BELLY = "#d9a05b";
const WING = "#5c1d10";
const HORN = "#e8dcc8";

export function DragonModel({ anim }: { anim: React.RefObject<DragonAnim> }) {
  const root = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const leftWing = useRef<THREE.Group>(null);
  const rightWing = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const fire = useRef<THREE.Group>(null);
  const fireLight = useRef<THREE.PointLight>(null);
  const deathProgress = useRef(0);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const a = anim.current;
    if (!a) return;

    // Wing flapping (faster when flying / climbing)
    const flapSpeed = a.flapSpeed || 6;
    const flap = Math.sin(t * flapSpeed) * (flapSpeed > 8 ? 0.75 : 0.5);
    if (leftWing.current) leftWing.current.rotation.z = 0.25 + flap;
    if (rightWing.current) rightWing.current.rotation.z = -0.25 - flap;

    // Tail sway
    if (tail.current) tail.current.rotation.y = Math.sin(t * 2.2) * 0.25;

    // Banking / pitching while flying
    if (tilt.current && !a.dead) {
      tilt.current.rotation.z = THREE.MathUtils.lerp(
        tilt.current.rotation.z,
        a.bank,
        1 - Math.exp(-6 * delta),
      );
      tilt.current.rotation.x = THREE.MathUtils.lerp(
        tilt.current.rotation.x,
        a.pitch,
        1 - Math.exp(-6 * delta),
      );
    }

    // Idle bob
    if (root.current && !a.dead) {
      root.current.position.y = Math.sin(t * 2) * 0.08;
    }

    // Fire breath visibility + flicker
    const firing = t < a.fireUntil;
    if (fire.current) {
      fire.current.visible = firing;
      if (firing) {
        const flicker = 1 + Math.sin(t * 40) * 0.15;
        fire.current.scale.set(flicker, flicker, 1 + Math.random() * 0.2);
      }
    }
    if (fireLight.current) {
      fireLight.current.intensity = firing ? 30 + Math.random() * 15 : 0;
    }

    // Death: topple over
    if (a.dead && root.current && deathProgress.current < 1) {
      deathProgress.current = Math.min(1, deathProgress.current + delta * 1.5);
      const p = deathProgress.current;
      root.current.rotation.z = (p * Math.PI) / 2.2;
      root.current.position.y = -p * 0.6;
    }
  });

  return (
    <group ref={root}>
      <group ref={tilt}>
        {/* Body */}
        <mesh position={[0, 1.1, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.7, 1.6, 6, 14]} />
          <meshStandardMaterial color={BODY} roughness={0.6} />
        </mesh>
        {/* Belly plate */}
        <mesh position={[0, 0.85, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.5, 1.4, 6, 12]} />
          <meshStandardMaterial color={BELLY} roughness={0.8} />
        </mesh>

        {/* Neck + head (front = +Z) */}
        <group position={[0, 1.5, 0.9]}>
          <mesh position={[0, 0.25, 0.25]} rotation={[0.6, 0, 0]} castShadow>
            <capsuleGeometry args={[0.32, 0.7, 6, 10]} />
            <meshStandardMaterial color={BODY} roughness={0.6} />
          </mesh>
          <group position={[0, 0.75, 0.75]}>
            {/* Skull */}
            <mesh castShadow>
              <boxGeometry args={[0.62, 0.5, 0.7]} />
              <meshStandardMaterial color={BODY} roughness={0.55} />
            </mesh>
            {/* Snout */}
            <mesh position={[0, -0.08, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.26, 0.7, 4]} />
              <meshStandardMaterial color={BODY} roughness={0.55} />
            </mesh>
            {/* Eyes */}
            <mesh position={[0.22, 0.12, 0.3]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial
                color="#ffcf3f"
                emissive="#ff9d00"
                emissiveIntensity={2.5}
              />
            </mesh>
            <mesh position={[-0.22, 0.12, 0.3]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial
                color="#ffcf3f"
                emissive="#ff9d00"
                emissiveIntensity={2.5}
              />
            </mesh>
            {/* Horns */}
            <mesh position={[0.2, 0.35, -0.2]} rotation={[-0.7, 0, 0.2]}>
              <coneGeometry args={[0.08, 0.5, 6]} />
              <meshStandardMaterial color={HORN} roughness={0.4} />
            </mesh>
            <mesh position={[-0.2, 0.35, -0.2]} rotation={[-0.7, 0, -0.2]}>
              <coneGeometry args={[0.08, 0.5, 6]} />
              <meshStandardMaterial color={HORN} roughness={0.4} />
            </mesh>

            {/* Fire breath */}
            <group ref={fire} visible={false} position={[0, -0.1, 1]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1.4]}>
                <coneGeometry args={[0.9, 3.2, 12, 1, true]} />
                <meshBasicMaterial
                  color="#ff6a00"
                  transparent
                  opacity={0.55}
                  blending={THREE.AdditiveBlending}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1]}>
                <coneGeometry args={[0.45, 2.4, 10, 1, true]} />
                <meshBasicMaterial
                  color="#ffd23f"
                  transparent
                  opacity={0.8}
                  blending={THREE.AdditiveBlending}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <pointLight
                ref={fireLight}
                color="#ff7b1c"
                distance={12}
                decay={2}
                intensity={0}
              />
            </group>
          </group>
        </group>

        {/* Wings */}
        <group position={[0.55, 1.6, 0.1]} ref={leftWing}>
          <mesh position={[1.1, 0, -0.2]} rotation={[0, 0.15, 0]} castShadow>
            <boxGeometry args={[2.2, 0.06, 1.3]} />
            <meshStandardMaterial
              color={WING}
              roughness={0.7}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
        <group position={[-0.55, 1.6, 0.1]} ref={rightWing}>
          <mesh position={[-1.1, 0, -0.2]} rotation={[0, -0.15, 0]} castShadow>
            <boxGeometry args={[2.2, 0.06, 1.3]} />
            <meshStandardMaterial
              color={WING}
              roughness={0.7}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* Tail */}
        <group position={[0, 1.1, -1.1]} ref={tail}>
          <mesh position={[0, 0, -0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <coneGeometry args={[0.4, 1.6, 8]} />
            <meshStandardMaterial color={BODY} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.1, -1.35]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.18, 1, 6]} />
            <meshStandardMaterial color={HORN} roughness={0.5} />
          </mesh>
        </group>

        {/* Legs */}
        {(
          [
            [0.5, 0.45, 0.55],
            [-0.5, 0.45, 0.55],
            [0.5, 0.45, -0.55],
            [-0.5, 0.45, -0.55],
          ] as [number, number, number][]
        ).map((p, i) => (
          <mesh key={i} position={p} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 0.9, 8]} />
            <meshStandardMaterial color={BODY} roughness={0.65} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
