"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import type { PlantEmotion } from "@/lib/types";
import { EMOTION_FACE } from "@/lib/types";
import type { PlantShape } from "@/lib/plant-visuals";

const EMOTION_BASE_HSL: Record<PlantEmotion, { h: number; s: number; l: number; potH: number }> = {
  joyful: { h: 140, s: 0.45, l: 0.62, potH: 22 },
  content: { h: 135, s: 0.4, l: 0.68, potH: 22 },
  thirsty: { h: 80, s: 0.35, l: 0.62, potH: 18 },
  wilting: { h: 55, s: 0.35, l: 0.5, potH: 15 },
  distressed: { h: 30, s: 0.3, l: 0.42, potH: 12 },
};

/** How much the plant droops (radians) and how slow its idle sway is per emotion. */
const EMOTION_DROOP: Record<PlantEmotion, number> = {
  joyful: 0,
  content: 0.03,
  thirsty: 0.12,
  wilting: 0.32,
  distressed: 0.5,
};

const EMOTION_SWAY_SPEED: Record<PlantEmotion, number> = {
  joyful: 1.6,
  content: 1.2,
  thirsty: 0.8,
  wilting: 0.5,
  distressed: 0.3,
};

function usePalette(emotion: PlantEmotion, hueShift: number) {
  return useMemo(() => {
    const base = EMOTION_BASE_HSL[emotion];
    // hueShift (0-1) nudges the hue by up to +/-40deg so same-species plants differ.
    const shiftDeg = (hueShift - 0.5) * 80;
    const leaf = new THREE.Color().setHSL(((base.h + shiftDeg + 360) % 360) / 360, base.s, base.l);
    const leafDark = new THREE.Color().setHSL(((base.h + shiftDeg + 360) % 360) / 360, base.s, Math.max(base.l - 0.18, 0.15));
    const pot = new THREE.Color().setHSL(((base.potH + shiftDeg * 0.4 + 360) % 360) / 360, 0.45, 0.55);
    return {
      leaf: `#${leaf.getHexString()}`,
      leafDark: `#${leafDark.getHexString()}`,
      pot: `#${pot.getHexString()}`,
    };
  }, [emotion, hueShift]);
}

function Leaf({
  angle,
  height,
  droop,
  color,
  swaySpeed,
  swayOffset,
  length = 0.9,
  width = 0.22,
}: {
  angle: number;
  height: number;
  droop: number;
  color: string;
  swaySpeed: number;
  swayOffset: number;
  length?: number;
  width?: number;
}) {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime() * swaySpeed + swayOffset;
    group.current.rotation.z = Math.sin(t) * 0.06 - droop;
  });

  return (
    <group position={[0, height, 0]} rotation={[0, angle, 0]}>
      <group ref={group} position={[0.18, 0, 0]}>
        <mesh castShadow position={[length * 0.38, 0.05, 0]} rotation={[0, 0, 0.15]}>
          <coneGeometry args={[width, length, 4, 1]} />
          <meshStandardMaterial color={color} roughness={0.6} flatShading />
        </mesh>
      </group>
    </group>
  );
}

/** Classic leafy houseplant: central stem with radial cone leaves + bud. */
function LeafyPlant({
  palette,
  droop,
  swaySpeed,
  scale,
}: {
  palette: { leaf: string; leafDark: string; pot: string };
  droop: number;
  swaySpeed: number;
  scale: number;
}) {
  const stemRef = useRef<THREE.Group>(null);
  const leaves = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, i) => ({
        angle: (i / 6) * Math.PI * 2,
        height: 0.55 + (i % 3) * 0.22,
        swayOffset: i * 0.7,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (!stemRef.current) return;
    const t = clock.getElapsedTime() * (swaySpeed * 0.5);
    stemRef.current.rotation.z = Math.sin(t) * 0.02 - droop * 0.3;
  });

  return (
    <group scale={scale} position={[0, 0.46, 0]} ref={stemRef}>
      <mesh castShadow position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 0.7, 8]} />
        <meshStandardMaterial color={palette.leafDark} roughness={0.8} />
      </mesh>
      {leaves.map((leaf, i) => (
        <Leaf
          key={i}
          angle={leaf.angle}
          height={leaf.height}
          droop={droop}
          color={palette.leaf}
          swaySpeed={swaySpeed}
          swayOffset={leaf.swayOffset}
        />
      ))}
      <mesh castShadow position={[0, 0.75 - droop * 0.4, 0]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color={palette.leaf} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Rosette succulent: layered spiky triangular leaves close to the soil. */
function SucculentPlant({
  palette,
  droop,
  swaySpeed,
  scale,
}: {
  palette: { leaf: string; leafDark: string; pot: string };
  droop: number;
  swaySpeed: number;
  scale: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const rows = useMemo(
    () => [
      { count: 8, height: 0.5, size: 0.3, tilt: 0.5 },
      { count: 6, height: 0.62, size: 0.24, tilt: 0.35 },
      { count: 4, height: 0.74, size: 0.16, tilt: 0.2 },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime() * swaySpeed * 0.3;
    groupRef.current.rotation.y = Math.sin(t) * 0.05;
  });

  return (
    <group ref={groupRef} scale={scale} position={[0, 0.46, 0]}>
      {rows.map((row, r) =>
        Array.from({ length: row.count }).map((_, i) => (
          <group
            key={`${r}-${i}`}
            position={[0, row.height, 0]}
            rotation={[row.tilt + droop * 0.6, (i / row.count) * Math.PI * 2, 0]}
          >
            <mesh castShadow position={[0, row.size * 0.5, 0]}>
              <coneGeometry args={[row.size * 0.45, row.size, 4]} />
              <meshStandardMaterial color={r === 0 ? palette.leafDark : palette.leaf} roughness={0.5} flatShading />
            </mesh>
          </group>
        ))
      )}
    </group>
  );
}

/** Tall statement plant: thick trunk with a canopy of long leaves near the top. */
function TallPlant({
  palette,
  droop,
  swaySpeed,
  scale,
}: {
  palette: { leaf: string; leafDark: string; pot: string };
  droop: number;
  swaySpeed: number;
  scale: number;
}) {
  const canopyRef = useRef<THREE.Group>(null);
  const leaves = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, i) => ({
        angle: (i / 7) * Math.PI * 2,
        swayOffset: i * 0.5,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (!canopyRef.current) return;
    const t = clock.getElapsedTime() * swaySpeed * 0.6;
    canopyRef.current.rotation.z = Math.sin(t) * 0.03 - droop * 0.5;
  });

  return (
    <group scale={scale} position={[0, 0.46, 0]}>
      <mesh castShadow position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 1.1, 8]} />
        <meshStandardMaterial color={palette.leafDark} roughness={0.85} />
      </mesh>
      <group ref={canopyRef} position={[0, 1.05, 0]}>
        {leaves.map((leaf, i) => (
          <Leaf
            key={i}
            angle={leaf.angle}
            height={0}
            droop={droop * 1.4}
            color={palette.leaf}
            swaySpeed={swaySpeed}
            swayOffset={leaf.swayOffset}
            length={0.7}
            width={0.14}
          />
        ))}
      </group>
    </group>
  );
}

/** Trailing vine: leaves cascading down and outward over the pot rim. */
function TrailingPlant({
  palette,
  droop,
  swaySpeed,
  scale,
}: {
  palette: { leaf: string; leafDark: string; pot: string };
  droop: number;
  swaySpeed: number;
  scale: number;
}) {
  const vines = useMemo(
    () =>
      Array.from({ length: 5 }).map((_, i) => ({
        angle: (i / 5) * Math.PI * 2,
        swayOffset: i * 0.9,
      })),
    []
  );

  return (
    <group scale={scale} position={[0, 0.46, 0]}>
      <mesh castShadow position={[0, 0.2, 0]}>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial color={palette.leafDark} roughness={0.7} />
      </mesh>
      {vines.map((vine, i) => (
        <VineArm
          key={i}
          angle={vine.angle}
          droop={droop}
          swaySpeed={swaySpeed}
          swayOffset={vine.swayOffset}
          color={palette.leaf}
        />
      ))}
    </group>
  );
}

function VineArm({
  angle,
  droop,
  swaySpeed,
  swayOffset,
  color,
}: {
  angle: number;
  droop: number;
  swaySpeed: number;
  swayOffset: number;
  color: string;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime() * swaySpeed + swayOffset;
    group.current.rotation.x = 1.1 + droop * 0.6 + Math.sin(t) * 0.05;
  });

  return (
    <group position={[0, 0.22, 0]} rotation={[0, angle, 0]}>
      <group ref={group} position={[0.16, 0, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} castShadow position={[0, -0.18 * i, 0.06 * i]}>
            <sphereGeometry args={[0.09 - i * 0.015, 8, 8]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Fern/feathery plant: many thin fronds radiating outward. */
function FernPlant({
  palette,
  droop,
  swaySpeed,
  scale,
}: {
  palette: { leaf: string; leafDark: string; pot: string };
  droop: number;
  swaySpeed: number;
  scale: number;
}) {
  const fronds = useMemo(
    () =>
      Array.from({ length: 10 }).map((_, i) => ({
        angle: (i / 10) * Math.PI * 2,
        swayOffset: i * 0.4,
      })),
    []
  );

  return (
    <group scale={scale} position={[0, 0.46, 0]}>
      {fronds.map((frond, i) => (
        <Leaf
          key={i}
          angle={frond.angle}
          height={0.4 + (i % 2) * 0.08}
          droop={droop * 0.8}
          color={palette.leaf}
          swaySpeed={swaySpeed}
          swayOffset={frond.swayOffset}
          length={0.5}
          width={0.09}
        />
      ))}
      <mesh castShadow position={[0, 0.42, 0]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color={palette.leafDark} roughness={0.7} />
      </mesh>
    </group>
  );
}

const SHAPE_COMPONENT: Record<
  PlantShape,
  typeof LeafyPlant
> = {
  leafy: LeafyPlant,
  succulent: SucculentPlant,
  tall: TallPlant,
  trailing: TrailingPlant,
  fern: FernPlant,
};

function PottedPlant({
  emotion,
  shape,
  hueShift,
  plantScale,
}: {
  emotion: PlantEmotion;
  shape: PlantShape;
  hueShift: number;
  plantScale: number;
}) {
  const palette = usePalette(emotion, hueShift);
  const droop = EMOTION_DROOP[emotion];
  const swaySpeed = EMOTION_SWAY_SPEED[emotion];
  const ShapeComponent = SHAPE_COMPONENT[shape];

  return (
    <group position={[0, -0.6, 0]}>
      {/* Pot */}
      <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.5, 0.62, 0.55, 16]} />
        <meshStandardMaterial color={palette.pot} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.54, 0.54, 0.08, 16]} />
        <meshStandardMaterial color={palette.pot} roughness={0.5} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.44, 0]}>
        <cylinderGeometry args={[0.46, 0.46, 0.04, 16]} />
        <meshStandardMaterial color="#5b4130" roughness={1} />
      </mesh>

      <ShapeComponent palette={palette} droop={droop} swaySpeed={swaySpeed} scale={plantScale} />
    </group>
  );
}

function EmotionFace({ emotion }: { emotion: PlantEmotion }) {
  return (
    <Html position={[0, 0.55, 0]} center distanceFactor={4} zIndexRange={[10, 0]}>
      <div className="pointer-events-none select-none rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-foreground shadow-sm">
        {EMOTION_FACE[emotion]}
      </div>
    </Html>
  );
}

/**
 * Interactive 3D rendered plant. Click/tap toggles the emotion face overlay.
 * Rendered with react-three-fiber using procedural geometry (no external
 * model assets). The `shape` prop picks a species-appropriate archetype
 * (leafy / succulent / tall / trailing / fern) and `hueShift` + `plantScale`
 * give each individual plant a unique look even when sharing a species.
 */
export function Plant3D({
  emotion,
  shape = "leafy",
  hueShift = 0.5,
  plantScale = 1,
  showFace = false,
  onToggleFace,
  height = 220,
  interactive = true,
}: {
  emotion: PlantEmotion;
  shape?: PlantShape;
  hueShift?: number;
  plantScale?: number;
  showFace?: boolean;
  onToggleFace?: () => void;
  height?: number;
  interactive?: boolean;
}) {
  return (
    <div
      style={{ height }}
      className="relative w-full cursor-pointer overflow-hidden rounded-2xl bg-gradient-to-b from-lavender/30 to-mint/20"
      onClick={interactive ? onToggleFace : undefined}
      role={interactive ? "button" : undefined}
      aria-label={interactive ? "Toggle plant mood" : undefined}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.6, 3], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight
          position={[2, 3, 2]}
          intensity={1.1}
          castShadow
          shadow-mapSize={[512, 512]}
        />
        <Suspense fallback={null}>
          <PottedPlant emotion={emotion} shape={shape} hueShift={hueShift} plantScale={plantScale} />
          {showFace && <EmotionFace emotion={emotion} />}
          <ContactShadows position={[0, -0.62, 0]} opacity={0.35} scale={3} blur={2} far={1} />
        </Suspense>
      </Canvas>
    </div>
  );
}
