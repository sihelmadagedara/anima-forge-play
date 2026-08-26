import { useMemo } from "react";
import * as THREE from "three";

const ARENA_FLOOR = 90;

type Peak = [x: number, z: number, radius: number, height: number];

/** Deterministic pseudo-random so the mountains never re-shuffle between renders. */
function rand(seed: number) {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

export function MountainTerrain() {
  const { peaks, hills, boulders, trees } = useMemo(() => {
    const peaks: Peak[] = [];
    // Ring of tall mountains framing the valley
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + rand(i) * 0.12;
      const dist = 70 + rand(i + 40) * 14;
      peaks.push([
        Math.cos(a) * dist,
        Math.sin(a) * dist,
        13 + rand(i + 80) * 9,
        22 + rand(i + 120) * 24,
      ]);
    }
    // Mid-field hills the dragon can weave between
    const hills: Peak[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.5 + rand(i + 200) * 0.5;
      const dist = 30 + rand(i + 240) * 22;
      hills.push([
        Math.cos(a) * dist,
        Math.sin(a) * dist,
        5 + rand(i + 280) * 4,
        7 + rand(i + 320) * 8,
      ]);
    }
    const boulders: Peak[] = [];
    for (let i = 0; i < 26; i++) {
      const a = rand(i + 400) * Math.PI * 2;
      const dist = 8 + rand(i + 440) * 52;
      boulders.push([
        Math.cos(a) * dist,
        Math.sin(a) * dist,
        0.6 + rand(i + 480) * 1.4,
        0,
      ]);
    }
    const trees: Peak[] = [];
    for (let i = 0; i < 34; i++) {
      const a = rand(i + 600) * Math.PI * 2;
      const dist = 16 + rand(i + 640) * 46;
      trees.push([
        Math.cos(a) * dist,
        Math.sin(a) * dist,
        1 + rand(i + 680) * 0.7,
        3.5 + rand(i + 720) * 3,
      ]);
    }
    return { peaks, hills, boulders, trees };
  }, []);

  return (
    <group>
      {/* Valley floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[ARENA_FLOOR, 72]} />
        <meshStandardMaterial color="#2a2b22" roughness={1} />
      </mesh>

      {/* Mountain ring */}
      {peaks.map(([x, z, r, h], i) => (
        <group key={`p${i}`} position={[x, 0, z]}>
          <mesh castShadow receiveShadow>
            <coneGeometry args={[r, h, 7]} />
            <meshStandardMaterial color="#3d3f47" roughness={1} flatShading />
          </mesh>
          {/* Snow cap */}
          <mesh position={[0, h * 0.32, 0]}>
            <coneGeometry args={[r * 0.36, h * 0.36, 7]} />
            <meshStandardMaterial color="#dfe7f0" roughness={0.85} flatShading />
          </mesh>
        </group>
      ))}

      {/* Inner hills */}
      {hills.map(([x, z, r, h], i) => (
        <mesh key={`h${i}`} position={[x, 0, z]} castShadow receiveShadow>
          <coneGeometry args={[r, h, 6]} />
          <meshStandardMaterial color="#43463c" roughness={1} flatShading />
        </mesh>
      ))}

      {/* Pines */}
      {trees.map(([x, z, r, h], i) => (
        <group key={`t${i}`} position={[x, 0, z]}>
          <mesh position={[0, h * 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.18, h * 0.4, 6]} />
            <meshStandardMaterial color="#4a3626" roughness={1} />
          </mesh>
          <mesh position={[0, h * 0.62, 0]} castShadow>
            <coneGeometry args={[r, h * 0.9, 7]} />
            <meshStandardMaterial color="#26402b" roughness={1} flatShading />
          </mesh>
        </group>
      ))}

      {/* Scattered boulders */}
      {boulders.map(([x, z, r], i) => (
        <mesh key={`b${i}`} position={[x, r * 0.5, z]} castShadow>
          <dodecahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color="#4b4a44" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export { ARENA_FLOOR };
