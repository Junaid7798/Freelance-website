'use client';

import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import Image from 'next/image';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  uniform float uHover;
  uniform vec2 uMouse;
  uniform float uTime;

  varying vec2 vUv;
  varying float vDist;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float dist = distance(uv, uMouse);
    vDist = dist;

    float wave = sin(dist * 14.0 - uTime * 5.0) * exp(-dist * 3.5);
    pos.z += wave * 0.08 * uHover;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHover;
  uniform vec2 uMouse;
  uniform vec2 uImageAspect;
  uniform vec2 uPlaneAspect;

  varying vec2 vUv;
  varying float vDist;

  vec2 containUv(vec2 uv, vec2 planeAspect, vec2 texAspect) {
    vec2 s = planeAspect;
    vec2 i = texAspect;
    float rs = s.x / s.y;
    float ri = i.x / i.y;
    vec2 newUv = uv;
    if (rs > ri) {
      float scale = ri / rs;
      newUv.x = (uv.x - 0.5) / scale + 0.5;
    } else {
      float scale = rs / ri;
      newUv.y = (uv.y - 0.5) / scale + 0.5;
    }
    return newUv;
  }

  void main() {
    vec2 uv = containUv(vUv, uPlaneAspect, uImageAspect);

    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.027, 0.027, 0.035, 1.0);
      return;
    }

    vec2 dir = normalize(vUv - uMouse + vec2(0.0001));
    float falloff = smoothstep(0.55, 0.0, vDist);
    float shift = (0.0018 + falloff * 0.0065) * uHover;

    vec2 uvR = clamp(uv + dir * shift, 0.0, 1.0);
    vec2 uvG = clamp(uv, 0.0, 1.0);
    vec2 uvB = clamp(uv - dir * shift, 0.0, 1.0);

    float r = texture2D(uTexture, uvR).r;
    float g = texture2D(uTexture, uvG).g;
    float b = texture2D(uTexture, uvB).b;

    vec3 col = vec3(r, g, b);
    col *= 1.0 + uHover * 0.05;

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface PlaneMeshProps {
  src: string;
  hoveredRef: React.MutableRefObject<boolean>;
  mouseUvRef: React.MutableRefObject<THREE.Vector2>;
  planeAspect: THREE.Vector2;
}

function TexturePlaneMesh({
  src,
  hoveredRef,
  mouseUvRef,
  planeAspect,
}: Readonly<PlaneMeshProps>): ReactElement | null {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const hoverSmooth = useRef(0);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [imageAspect, setImageAspect] = useState(() => new THREE.Vector2(16, 10));

  useEffect(() => {
    let mounted = true;
    let loadedTex: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.load(src, (tex) => {
      if (!mounted) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      loadedTex = tex;
      const img = tex.image as { width?: number; height?: number } | undefined;
      setImageAspect(new THREE.Vector2(img?.width || 16, img?.height || 10));
      setTexture(tex);
    });
    return () => {
      mounted = false;
      loadedTex?.dispose();
    };
  }, [src]);

  const uniforms = useMemo(
    () => ({
      uTexture: { value: null as THREE.Texture | null },
      uHover: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
      uImageAspect: { value: new THREE.Vector2(16, 10) },
      uPlaneAspect: { value: new THREE.Vector2(16, 10) },
    }),
    [],
  );

  useFrame((_state, delta) => {
    const mat = materialRef.current;
    if (!mat) return;
    if (mat.uniforms.uTexture.value !== texture) {
      mat.uniforms.uTexture.value = texture;
    }
    mat.uniforms.uImageAspect.value.copy(imageAspect);
    mat.uniforms.uPlaneAspect.value.copy(planeAspect);
    const clamped = Math.min(delta, 0.05);
    const target = hoveredRef.current ? 1 : 0;
    hoverSmooth.current = THREE.MathUtils.lerp(
      hoverSmooth.current,
      target,
      1 - Math.exp(-9 * clamped),
    );
    mat.uniforms.uHover.value = hoverSmooth.current;
    mat.uniforms.uTime.value += clamped;
    mat.uniforms.uMouse.value.lerp(mouseUvRef.current, 1 - Math.exp(-12 * clamped));
  });

  if (!texture) return null;

  return (
    <mesh>
      <planeGeometry args={[2, 2, 24, 24]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
      />
    </mesh>
  );
}

interface WebGLWorkPlaneProps {
  src: string;
  alt: string;
  priority?: boolean;
  loading?: 'eager' | 'lazy';
  sizes?: string;
}

export default function WebGLWorkPlane({
  src,
  alt,
  priority = false,
  loading,
  sizes = '(max-width: 1024px) 100vw, 60vw',
}: Readonly<WebGLWorkPlaneProps>): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(false);
  const mouseUvRef = useRef(new THREE.Vector2(0.5, 0.5));
  const leaveTimerRef = useRef<number | null>(null);

  const [hasFinePointer, setHasFinePointer] = useState(false);
  const [canvasMounted, setCanvasMounted] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [planeAspect, setPlaneAspect] = useState(() => new THREE.Vector2(16, 10));

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)');
    const sync = () => setHasFinePointer(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

  function handlePointerEnter() {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setPlaneAspect(new THREE.Vector2(rect.width, rect.height));
      }
    }
    hoveredRef.current = true;
    setCanvasMounted(true);
    setIsHovering(true);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const u = (event.clientX - rect.left) / Math.max(1, rect.width);
    const v = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
    mouseUvRef.current.set(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
  }

  function handlePointerLeave() {
    hoveredRef.current = false;
    setIsHovering(false);
    // Unmount WebGL canvas cleanly after exit settle so GPU contexts never accumulate
    leaveTimerRef.current = window.setTimeout(() => {
      if (!hoveredRef.current) {
        setCanvasMounted(false);
      }
    }, 320);
  }

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative h-full w-full overflow-hidden bg-[#070709]"
    >
      {/* Base crisp image ensures instant LCP / zero-flash fallback */}
      <Image
        src={src}
        alt={alt}
        width={1440}
        height={900}
        priority={priority}
        loading={priority ? undefined : loading}
        sizes={sizes}
        className="h-full w-full object-contain object-center"
      />

      {hasFinePointer && canvasMounted && !contextLost && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
            isHovering ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Canvas
            dpr={[1, 1.5]}
            frameloop={isHovering ? 'always' : 'demand'}
            orthographic
            camera={{ position: [0, 0, 2], left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 10 }}
            gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
            }}
            className="h-full w-full"
          >
            <TexturePlaneMesh
              src={src}
              hoveredRef={hoveredRef}
              mouseUvRef={mouseUvRef}
              planeAspect={planeAspect}
            />
          </Canvas>
        </div>
      )}
    </div>
  );
}
