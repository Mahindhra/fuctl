import React, { Component, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useReducedMotion } from '../hooks/useReducedMotion';

function createPetalGeometry(width: number, length: number, cupDepth: number): THREE.BufferGeometry {
  const segX = 14;
  const segY = 22;
  const geom = new THREE.PlaneGeometry(width, length, segX, segY);
  geom.translate(0, length / 2, 0);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = y / length; // 0 at base, 1 at tip

    // Teardrop botanical silhouette: narrow base, wide belly, pointed tip
    const profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const nx = x * (0.28 + 0.95 * profile);

    // Gentle outward arch along length + concave cupping across width
    const arch = Math.sin(t * Math.PI * 0.85) * cupDepth - t * t * (cupDepth * 0.55);
    const crossCup = (nx * nx) / (width * width + 0.001) * (cupDepth * 0.95);

    pos.setXYZ(i, nx, y, arch + crossCup);
  }
  geom.computeVertexNormals();
  return geom;
}

interface PetalLayerProps {
  count: number;
  width: number;
  length: number;
  cupDepth: number;
  tiltAngle: number;
  yOffset: number;
  phaseOffset: number;
  color: string;
  emissive: string;
  emissiveIntensity: number;
  metalness?: number;
  roughness?: number;
}

const PetalLayer: React.FC<PetalLayerProps> = ({
  count,
  width,
  length,
  cupDepth,
  tiltAngle,
  yOffset,
  phaseOffset,
  color,
  emissive,
  emissiveIntensity,
  metalness = 0.22,
  roughness = 0.28,
}) => {
  const geometry = useMemo(
    () => createPetalGeometry(width, length, cupDepth),
    [width, length, cupDepth]
  );

  const petals = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => {
      const angle = (idx / count) * Math.PI * 2 + phaseOffset;
      return { angle, key: idx };
    });
  }, [count, phaseOffset]);

  return (
    <group position={[0, yOffset, 0]}>
      {petals.map(({ angle, key }) => (
        <group key={key} rotation={[0, angle, 0]}>
          <mesh geometry={geometry} rotation={[tiltAngle, 0, 0]} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={color}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
              metalness={metalness}
              roughness={roughness}
              clearcoat={0.75}
              clearcoatRoughness={0.2}
              iridescence={0.45}
              iridescenceIOR={1.35}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const StamenCrown: React.FC = () => {
  const stamens = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => {
      const angle = (i / 18) * Math.PI * 2;
      const radius = 0.22 + (i % 2) * 0.12;
      const height = 0.65 + (i % 3) * 0.12;
      return { angle, radius, height, key: i };
    });
  }, []);

  return (
    <group position={[0, 0.18, 0]}>
      {/* Glowing central pistil */}
      <mesh position={[0, 0.25, 0]}>
        <sphereGeometry args={[0.26, 28, 28]} />
        <meshStandardMaterial
          color="#f6df9b"
          emissive="#e7c873"
          emissiveIntensity={1.3}
          roughness={0.2}
          metalness={0.5}
        />
      </mesh>
      <pointLight position={[0, 0.45, 0]} intensity={2.2} distance={5} color="#f6df9b" />

      {stamens.map(({ angle, radius, height, key }) => {
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return (
          <group key={key} position={[x, 0, z]} rotation={[z * 0.9, 0, -x * 0.9]}>
            <mesh position={[0, height / 2, 0]}>
              <cylinderGeometry args={[0.014, 0.022, height, 8]} />
              <meshStandardMaterial
                color="#e7c873"
                emissive="#b59449"
                emissiveIntensity={0.45}
                metalness={0.4}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[0, height, 0]}>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshStandardMaterial
                color="#fff3c4"
                emissive="#f6df9b"
                emissiveIntensity={1.6}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const FlowerAssembly: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const flowerRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const { pointer } = useThree();

  useFrame((state, delta) => {
    if (reducedMotion || !flowerRef.current) return;
    const t = state.clock.getElapsedTime();

    flowerRef.current.rotation.y += delta * 0.16;
    const targetRotX = 0.28 + pointer.y * 0.18;
    const targetRotZ = -pointer.x * 0.16;
    flowerRef.current.rotation.x = THREE.MathUtils.lerp(
      flowerRef.current.rotation.x,
      targetRotX,
      0.04
    );
    flowerRef.current.rotation.z = THREE.MathUtils.lerp(
      flowerRef.current.rotation.z,
      targetRotZ,
      0.04
    );

    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.12;
    }
  });

  return (
    <>
      <Float
        speed={reducedMotion ? 0 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.15}
        floatIntensity={reducedMotion ? 0 : 0.35}
      >
        <group ref={flowerRef} rotation={[0.28, 0, 0]} position={[0, -0.25, 0]} scale={1.15}>
          {/* Calyx / Stem Base */}
          <mesh position={[0, -0.55, 0]}>
            <cylinderGeometry args={[0.09, 0.06, 1.15, 16]} />
            <meshStandardMaterial color="#0b3b28" roughness={0.45} metalness={0.2} />
          </mesh>

          {/* Outer Emerald Guard Petals */}
          <PetalLayer
            count={8}
            width={1.15}
            length={2.25}
            cupDepth={0.48}
            tiltAngle={1.08}
            yOffset={-0.02}
            phaseOffset={0}
            color="#0b4631"
            emissive="#064e3b"
            emissiveIntensity={0.32}
            metalness={0.25}
            roughness={0.34}
          />

          {/* Mid Luminous Jade Petals */}
          <PetalLayer
            count={8}
            width={0.96}
            length={1.92}
            cupDepth={0.44}
            tiltAngle={0.78}
            yOffset={0.05}
            phaseOffset={Math.PI / 8}
            color="#10b981"
            emissive="#047857"
            emissiveIntensity={0.4}
            metalness={0.2}
            roughness={0.24}
          />

          {/* Inner Champagne-Gold Crown Petals */}
          <PetalLayer
            count={6}
            width={0.72}
            length={1.45}
            cupDepth={0.38}
            tiltAngle={0.48}
            yOffset={0.12}
            phaseOffset={Math.PI / 6}
            color="#e7c873"
            emissive="#b59449"
            emissiveIntensity={0.35}
            metalness={0.38}
            roughness={0.22}
          />

          <StamenCrown />
        </group>
      </Float>

      {/* Subtle Orbital Bio-Scan Ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.3, 0.2, 0]} position={[0, -0.2, 0]}>
        <torusGeometry args={[2.55, 0.008, 12, 120]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.32} />
      </mesh>
      <mesh rotation={[Math.PI / 2.6, -0.35, 0]} position={[0, -0.15, 0]}>
        <torusGeometry args={[3.05, 0.006, 12, 120]} />
        <meshBasicMaterial color="#e7c873" transparent opacity={0.2} />
      </mesh>

      {!reducedMotion && (
        <>
          <Sparkles
            count={65}
            scale={[6.5, 5, 6.5]}
            size={2.2}
            speed={0.35}
            opacity={0.7}
            color="#e7c873"
          />
          <Sparkles
            count={55}
            scale={[7.5, 5.5, 7.5]}
            size={1.8}
            speed={0.25}
            opacity={0.55}
            color="#34d399"
          />
        </>
      )}
    </>
  );
};

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="h-64 w-64 rounded-full bg-gradient-to-tr from-emerald-900/40 via-emerald-500/20 to-gold-soft/30 blur-2xl" />
        </div>
      );
    }
    return this.props.children;
  }
}

export const BotanicalFlowerScene: React.FC<{ className?: string }> = ({ className = '' }) => {
  const reducedMotion = useReducedMotion();

  return (
    <div className={`relative h-full w-full ${className}`} aria-hidden="true">
      <WebGLErrorBoundary>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 1.3, 5.8], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.45} color="#a7f3d0" />
          <directionalLight position={[4, 6, 4]} intensity={2.2} color="#f6df9b" />
          <directionalLight position={[-5, 3, -3]} intensity={1.4} color="#34d399" />
          <spotLight
            position={[0, 6, 2]}
            angle={0.45}
            penumbra={0.8}
            intensity={2.4}
            color="#ffffff"
          />
          <FlowerAssembly reducedMotion={reducedMotion} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
};
