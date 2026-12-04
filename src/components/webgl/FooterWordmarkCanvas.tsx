'use client';

import { useEffect, useMemo, useRef, useState, type ReactElement, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uReform;
  uniform vec2 uMouse;
  uniform float uMouseActive;
  uniform float uPixelRatio;

  attribute vec3 aTarget;
  attribute vec3 aRandom;
  attribute float aColorMix;

  varying float vColorMix;
  varying float vAlpha;

  float easeOutCubic(float t) {
    return 1.0 - pow(1.0 - t, 3.0);
  }

  void main() {
    float t = easeOutCubic(clamp(uReform, 0.0, 1.0));
    vec3 pos = mix(position, aTarget, t);

    // Gentle living shimmer once formed
    pos.x += sin(uTime * 1.1 + aRandom.x * 6.2831) * 0.015 * t;
    pos.y += cos(uTime * 0.9 + aRandom.y * 6.2831) * 0.015 * t;

    // Interactive pointer repulsion across the wordmark
    vec3 mouseWorld = vec3(uMouse.x * 5.2, uMouse.y * 1.6, 0.0);
    vec3 away = pos - mouseWorld;
    float dist = length(away.xy);
    float push = smoothstep(1.35, 0.0, dist) * uMouseActive;
    pos += normalize(away + vec3(0.0001)) * push * 0.42;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float size = (9.5 + aRandom.z * 7.5) * uPixelRatio;
    gl_PointSize = clamp(size / max(1.0, -mvPosition.z), 1.6, 5.5);

    vColorMix = clamp(aColorMix + push * 0.65, 0.0, 1.0);
    vAlpha = mix(0.55, 0.96, aRandom.y);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vColorMix;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.08, d);

    vec3 offWhite = vec3(0.957, 0.953, 0.933);
    vec3 signalOrange = vec3(1.0, 0.357, 0.122);
    vec3 col = mix(offWhite, signalOrange, vColorMix);

    gl_FragColor = vec4(col, core * vAlpha);
  }
`;

function sampleWordmarkTargets(isMobile: boolean): {
  chaos: Float32Array;
  targets: Float32Array;
  randoms: Float32Array;
  colorMix: Float32Array;
  count: number;
} {
  const width = 1024;
  const height = 260;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const collected: Array<{ x: number; y: number; orange: boolean }> = [];
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 184px "Space Grotesk", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FLOUGHT', width / 2, height / 2 + 4);

    const img = ctx.getImageData(0, 0, width, height).data;
    const step = isMobile ? 5 : 3;

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const alpha = img[(y * width + x) * 4 + 3];
        if (alpha > 110) {
          const nx = ((x / width) - 0.5) * 9.8;
          const ny = -((y / height) - 0.5) * 2.55;
          // Accent the opening F region subtly in Signal Orange
          const orange = x < width * 0.24 || (x + y) % 19 === 0;
          collected.push({ x: nx, y: ny, orange });
        }
      }
    }
  }

  const count = collected.length;
  const chaos = new Float32Array(count * 3);
  const targets = new Float32Array(count * 3);
  const randoms = new Float32Array(count * 3);
  const colorMix = new Float32Array(count);

  let seed = 918273;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const pt = collected[i];
    targets[i3] = pt.x;
    targets[i3 + 1] = pt.y;
    targets[i3 + 2] = (rand() - 0.5) * 0.08;

    chaos[i3] = (rand() - 0.5) * 12.0;
    chaos[i3 + 1] = (rand() - 0.5) * 4.8;
    chaos[i3 + 2] = (rand() - 0.5) * 3.5;

    randoms[i3] = rand();
    randoms[i3 + 1] = rand();
    randoms[i3 + 2] = rand();
    colorMix[i] = pt.orange ? 0.95 : rand() * 0.16;
  }

  return { chaos, targets, randoms, colorMix, count };
}

function WordmarkPoints({
  active,
  isMobile,
}: {
  active: boolean;
  isMobile: boolean;
}): ReactElement | null {
  const { pointer } = useThree();
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const reformProgress = useRef(0);
  const mouseSmoothed = useRef(new THREE.Vector2(0, 0));
  const mouseActive = useRef(0);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const readyPromise = document.fonts?.ready ?? Promise.resolve();
    readyPromise.then(() => {
      if (alive) setFontsReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const buffers = useMemo(() => {
    if (!fontsReady) return null;
    return sampleWordmarkTargets(isMobile);
  }, [fontsReady, isMobile]);

  const geometry = useMemo(() => {
    if (!buffers) return null;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(buffers.chaos, 3));
    geom.setAttribute('aTarget', new THREE.BufferAttribute(buffers.targets, 3));
    geom.setAttribute('aRandom', new THREE.BufferAttribute(buffers.randoms, 3));
    geom.setAttribute('aColorMix', new THREE.BufferAttribute(buffers.colorMix, 1));
    return geom;
  }, [buffers]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uReform: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uMouseActive: { value: 0 },
      uPixelRatio: { value: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 1.5) },
    }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  useFrame((_state, delta) => {
    const mat = materialRef.current;
    if (!active || !mat) return;
    const clamped = Math.min(delta, 0.05);

    mat.uniforms.uTime.value += clamped;
    reformProgress.current = Math.min(1, reformProgress.current + clamped * 0.9);
    mat.uniforms.uReform.value = reformProgress.current;

    mouseSmoothed.current.x = THREE.MathUtils.lerp(
      mouseSmoothed.current.x,
      pointer.x,
      1 - Math.exp(-10 * clamped),
    );
    mouseSmoothed.current.y = THREE.MathUtils.lerp(
      mouseSmoothed.current.y,
      pointer.y,
      1 - Math.exp(-10 * clamped),
    );
    const hasPointer = Math.abs(pointer.x) > 0.001 || Math.abs(pointer.y) > 0.001;
    mouseActive.current = THREE.MathUtils.lerp(
      mouseActive.current,
      hasPointer ? 1 : 0,
      1 - Math.exp(-4 * clamped),
    );

    mat.uniforms.uMouse.value.copy(mouseSmoothed.current);
    mat.uniforms.uMouseActive.value = mouseActive.current;
  });

  if (!geometry) return null;

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
      />
    </points>
  );
}

interface FooterWordmarkCanvasProps {
  active: boolean;
  isMobile: boolean;
  eventSource?: RefObject<HTMLDivElement | null>;
}

export default function FooterWordmarkCanvas({
  active,
  isMobile,
  eventSource,
}: FooterWordmarkCanvasProps): ReactElement {
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return (
      <p className="select-none text-center font-display text-[15vw] font-semibold leading-none tracking-[-0.05em] text-[var(--ink)]">
        FLOUGHT
      </p>
    );
  }

  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? 'always' : 'demand'}
      eventSource={eventSource as RefObject<HTMLElement>}
      eventPrefix="client"
      camera={{ position: [0, 0, 5.2], fov: 42, near: 0.1, far: 30 }}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setContextLost(true);
        });
      }}
      className="h-full w-full"
    >
      <WordmarkPoints active={active} isMobile={isMobile} />
    </Canvas>
  );
}
