'use client';

import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactElement, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { buildParticleBuffers } from './particleShapes';

export interface ScrollMorphState {
  /** Normalized 0..4 progression: 0=Hero Chaos, 1=Knot, 2=Incident Pulse, 3=Streamlines, 4=Browser */
  stageProgress: number;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uStage;
  uniform vec2 uMouse;
  uniform float uMouseActive;
  uniform float uPixelRatio;
  uniform float uPointScale;

  attribute vec3 aKnot;
  attribute vec3 aPulse;
  attribute vec3 aStream;
  attribute vec3 aBrowser;
  attribute vec3 aRandom;
  attribute float aColorMix;

  varying float vColorMix;
  varying float vAlpha;
  varying float vProximity;

  float easeInOutCubic(float t) {
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float s = clamp(uStage, 0.0, 4.0);
    vec3 targetPos;

    if (s < 1.0) {
      float t = easeInOutCubic(s);
      targetPos = mix(position, aKnot, t);
    } else if (s < 2.0) {
      float t = easeInOutCubic(s - 1.0);
      targetPos = mix(aKnot, aPulse, t);
    } else if (s < 3.0) {
      float t = easeInOutCubic(s - 2.0);
      targetPos = mix(aPulse, aStream, t);
    } else {
      float t = easeInOutCubic(s - 3.0);
      targetPos = mix(aStream, aBrowser, t);
    }

    // Organic motion per stage
    float chaosAmt = max(0.0, 1.0 - s * 0.65);
    float driftX = sin(uTime * 0.45 + aRandom.x * 6.2831) * 0.24 * chaosAmt;
    float driftY = cos(uTime * 0.38 + aRandom.y * 6.2831) * 0.22 * chaosAmt;
    float driftZ = sin(uTime * 0.32 + aRandom.z * 6.2831) * 0.24 * chaosAmt;

    // Incident pulse ring wave near stage 2
    float pulseWeight = max(0.0, 1.0 - abs(s - 2.0));
    float radialDist = length(targetPos.xy - vec2(1.1, 0.0));
    float ripple = sin(radialDist * 3.2 - uTime * 3.8) * 0.14 * pulseWeight;
    targetPos.z += ripple;

    // Laminar horizontal stream flow near stage 3
    float streamWeight = max(0.0, 1.0 - abs(s - 3.0));
    if (streamWeight > 0.01) {
      float flowOffset = mod(targetPos.x + uTime * 1.45 + 7.8, 15.6) - 7.8;
      targetPos.x = mix(targetPos.x, flowOffset, streamWeight);
    }

    targetPos += vec3(driftX, driftY, driftZ);

    // Cursor gravity well pulls particles toward order around pointer
    vec3 mouseWorld = vec3(uMouse.x * 5.8, uMouse.y * 3.5, 0.0);
    vec3 toMouse = mouseWorld - targetPos;
    float dist = length(toMouse);
    float influence = smoothstep(3.1, 0.0, dist) * uMouseActive;
    vec3 swirl = vec3(-toMouse.y, toMouse.x, 0.0) * 0.22;
    targetPos += (toMouse * 0.42 + swirl) * influence;

    vec4 mvPosition = modelViewMatrix * vec4(targetPos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float baseSize = (22.0 + aRandom.x * 18.0) * uPixelRatio * uPointScale;
    gl_PointSize = clamp(baseSize / max(1.0, -mvPosition.z), 2.2, 16.0);

    vColorMix = clamp(aColorMix + influence * 0.55 + pulseWeight * 0.18, 0.0, 1.0);
    vProximity = influence;
    vAlpha = mix(0.45, 0.92, aRandom.y) * smoothstep(-14.0, -1.5, mvPosition.z);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vColorMix;
  varying float vAlpha;
  varying float vProximity;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp luminous core + subtle bloom halo
    float core = smoothstep(0.5, 0.06, d);
    float halo = pow(core, 1.85);

    vec3 offWhite = vec3(0.957, 0.953, 0.933);
    vec3 signalOrange = vec3(1.0, 0.357, 0.122);
    vec3 col = mix(offWhite, signalOrange, vColorMix);
    col += signalOrange * vProximity * 0.28;

    gl_FragColor = vec4(col, halo * vAlpha * 0.94);
  }
`;

interface ParticleFieldProps {
  count: number;
  scrollStateRef: MutableRefObject<ScrollMorphState>;
  active: boolean;
}

function ParticleField({ count, scrollStateRef, active }: ParticleFieldProps): ReactElement {
  const { pointer, viewport } = useThree();
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const mouseSmoothed = useRef(new THREE.Vector2(0, 0));
  const mouseActive = useRef(0);
  const stageSmoothed = useRef(0);

  const buffers = useMemo(() => buildParticleBuffers(count), [count]);

  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(buffers.chaos, 3));
    geom.setAttribute('aKnot', new THREE.BufferAttribute(buffers.knot, 3));
    geom.setAttribute('aPulse', new THREE.BufferAttribute(buffers.pulse, 3));
    geom.setAttribute('aStream', new THREE.BufferAttribute(buffers.streamlines, 3));
    geom.setAttribute('aBrowser', new THREE.BufferAttribute(buffers.browser, 3));
    geom.setAttribute('aRandom', new THREE.BufferAttribute(buffers.randoms, 3));
    geom.setAttribute('aColorMix', new THREE.BufferAttribute(buffers.colorMix, 1));
    return geom;
  }, [buffers]);

  const initialUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStage: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uMouseActive: { value: 0 },
      uPixelRatio: { value: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 1.75) },
      uPointScale: { value: count < 10000 ? 1.35 : 1.0 },
    }),
    [count],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((_state, delta) => {
    const mat = materialRef.current;
    if (!active || !mat) return;
    const clampedDelta = Math.min(delta, 0.05);

    mat.uniforms.uTime.value += clampedDelta;

    const targetStage = scrollStateRef.current.stageProgress;
    stageSmoothed.current = THREE.MathUtils.lerp(
      stageSmoothed.current,
      targetStage,
      1 - Math.exp(-8 * clampedDelta),
    );
    mat.uniforms.uStage.value = stageSmoothed.current;

    const aspectFactor = viewport.aspect > 1 ? 1.15 : 0.75;
    mouseSmoothed.current.x = THREE.MathUtils.lerp(
      mouseSmoothed.current.x,
      pointer.x * aspectFactor,
      1 - Math.exp(-10 * clampedDelta),
    );
    mouseSmoothed.current.y = THREE.MathUtils.lerp(
      mouseSmoothed.current.y,
      pointer.y,
      1 - Math.exp(-10 * clampedDelta),
    );

    const hasPointerMoved = Math.abs(pointer.x) > 0.001 || Math.abs(pointer.y) > 0.001;
    mouseActive.current = THREE.MathUtils.lerp(
      mouseActive.current,
      hasPointerMoved ? 1 : 0,
      1 - Math.exp(-4 * clampedDelta),
    );

    mat.uniforms.uMouse.value.copy(mouseSmoothed.current);
    mat.uniforms.uMouseActive.value = mouseActive.current;
  });

  return (
    <points geometry={geometry} frustumCulled={false} position={[2.1, 0.05, 0]}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={initialUniforms}
      />
    </points>
  );
}

interface ChaosToSignalCanvasProps {
  scrollStateRef: MutableRefObject<ScrollMorphState>;
  active: boolean;
  isMobile: boolean;
  eventSource?: RefObject<HTMLElement | null>;
}

function particleCount(isMobile: boolean): number {
  if (isMobile) return 3800;
  if (typeof navigator === 'undefined') return 14000;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memory = nav.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (memory <= 4 || cores <= 4) return 7000;
  if (memory <= 8) return 16000;
  return 24000;
}

export default function ChaosToSignalCanvas({
  scrollStateRef,
  active,
  isMobile,
  eventSource,
}: ChaosToSignalCanvasProps): ReactElement {
  const [contextLost, setContextLost] = useState(false);
  const [mounted, setMounted] = useState(false);
  const count = particleCount(isMobile);

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), isMobile ? 280 : 60);
    return () => window.clearTimeout(timer);
  }, [isMobile]);

  if (contextLost || !mounted) {
    return (
      <div
        aria-hidden="true"
        className="h-full w-full bg-[radial-gradient(ellipse_60%_50%_at_70%_40%,rgba(255,91,31,0.14),transparent_70%)]"
      />
    );
  }

  return (
    <Canvas
      dpr={[1, isMobile ? 1.15 : 1.5]}
      frameloop={active ? 'always' : 'demand'}
      eventSource={eventSource as RefObject<HTMLElement>}
      eventPrefix="client"
      camera={{ position: [0.2, 0, 6.2], fov: 48, near: 0.1, far: 50 }}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault();
          setContextLost(true);
        });
      }}
      className="h-full w-full"
    >
      <ParticleField count={count} scrollStateRef={scrollStateRef} active={active} />
    </Canvas>
  );
}
