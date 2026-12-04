export interface ParticleBuffers {
  count: number;
  chaos: Float32Array;
  knot: Float32Array;
  pulse: Float32Array;
  streamlines: Float32Array;
  browser: Float32Array;
  randoms: Float32Array;
  colorMix: Float32Array;
}

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates deterministic Float32Array targets for 5 particle formations:
 * 0: Chaos field, 1: Tangled knot, 2: Incident pulse, 3: Streamlines, 4: Browser outline.
 */
export function buildParticleBuffers(count: number): ParticleBuffers {
  const rand = createRng(20261205);
  const chaos = new Float32Array(count * 3);
  const knot = new Float32Array(count * 3);
  const pulse = new Float32Array(count * 3);
  const streamlines = new Float32Array(count * 3);
  const browser = new Float32Array(count * 3);
  const randoms = new Float32Array(count * 3);
  const colorMix = new Float32Array(count);

  const ribbonCount = 9;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const tNorm = i / count;

    randoms[i3] = rand();
    randoms[i3 + 1] = rand();
    randoms[i3 + 2] = rand();
    colorMix[i] = rand() < 0.28 ? 1.0 : rand() * 0.35;

    // 0. Chaos: wide scattered 3D cloud
    const angle = rand() * Math.PI * 2;
    const radius = 1.5 + Math.pow(rand(), 0.65) * 6.5;
    chaos[i3] = Math.cos(angle) * radius * 1.45 + (rand() - 0.5) * 2.2;
    chaos[i3 + 1] = (rand() - 0.5) * 6.8;
    chaos[i3 + 2] = Math.sin(angle) * radius * 0.7 - 1.5 + (rand() - 0.5) * 2.5;

    // 1. Tangled knot: chaotic 3D trefoil/Lissajous bundle
    const u = tNorm * Math.PI * 16 + rand() * 0.25;
    const spread = (rand() - 0.5) * 0.55;
    const knotR = 2.0 + 0.75 * Math.cos(3 * u);
    knot[i3] = knotR * Math.cos(2 * u) + spread + 1.55;
    knot[i3 + 1] = knotR * Math.sin(2 * u) * 0.85 + (rand() - 0.5) * 0.55;
    knot[i3 + 2] = 1.15 * Math.sin(3 * u) + (rand() - 0.5) * 0.55;

    // 2. Incident-alert pulse: concentric radial rings + central alert beacon
    const ringIndex = i % 7;
    const ringRadius = ringIndex === 0 ? rand() * 0.45 : 0.75 + ringIndex * 0.62 + (rand() - 0.5) * 0.08;
    const theta = rand() * Math.PI * 2;
    const spike = ringIndex > 0 && rand() < 0.12 ? Math.sin(theta * 6) * 0.28 : 0;
    pulse[i3] = Math.cos(theta) * (ringRadius + spike) + 1.55;
    pulse[i3 + 1] = Math.sin(theta) * (ringRadius + spike) * 0.88;
    pulse[i3 + 2] = (rand() - 0.5) * 0.25 + (ringIndex === 0 ? 0.6 : 0);

    // 3. Clean flowing streamlines: 9 horizontal laminar ribbons
    const lane = i % ribbonCount;
    const laneNorm = (lane / (ribbonCount - 1)) * 2 - 1;
    const xFlow = (tNorm * 2 - 1) * 7.8 + (rand() - 0.5) * 0.25;
    const yWave = laneNorm * 2.35 + Math.sin(xFlow * 0.55 + lane * 0.6) * 0.42;
    const zWave = Math.cos(xFlow * 0.45 + lane * 0.5) * 0.45 + (rand() - 0.5) * 0.08;
    streamlines[i3] = xFlow;
    streamlines[i3 + 1] = yWave + (rand() - 0.5) * 0.07;
    streamlines[i3 + 2] = zWave;

    // 4. Browser window outline + layout blocks
    const bx = 1.6;
    const w = 5.4;
    const h = 3.5;
    const halfW = w * 0.5;
    const halfH = h * 0.5;
    const segment = rand();
    let px = 0;
    let py = 0;
    let pz = (rand() - 0.5) * 0.08;

    if (segment < 0.42) {
      // Outer browser frame perimeter
      const edge = Math.floor(rand() * 4);
      const pos = (rand() - 0.5) * 2;
      if (edge === 0) {
        px = pos * halfW;
        py = halfH;
      } else if (edge === 1) {
        px = pos * halfW;
        py = -halfH;
      } else if (edge === 2) {
        px = -halfW;
        py = pos * halfH;
      } else {
        px = halfW;
        py = pos * halfH;
      }
    } else if (segment < 0.56) {
      // Top address bar divider & traffic dots
      if (rand() < 0.82) {
        px = (rand() - 0.5) * w;
        py = halfH - 0.48;
      } else {
        const dotIdx = Math.floor(rand() * 3);
        const dotAngle = rand() * Math.PI * 2;
        px = -halfW + 0.35 + dotIdx * 0.22 + Math.cos(dotAngle) * 0.045;
        py = halfH - 0.24 + Math.sin(dotAngle) * 0.045;
      }
    } else if (segment < 0.78) {
      // Hero card rectangle inside browser
      const cw = 2.35;
      const ch = 1.95;
      const cx = -1.15;
      const cy = -0.15;
      const edge = Math.floor(rand() * 4);
      const pos = (rand() - 0.5) * 2;
      if (edge < 2) {
        px = cx + pos * (cw * 0.5);
        py = cy + (edge === 0 ? ch * 0.5 : -ch * 0.5);
      } else {
        px = cx + (edge === 2 ? -cw * 0.5 : cw * 0.5);
        py = cy + pos * (ch * 0.5);
      }
    } else {
      // Right-column editorial content lines inside browser
      const lineIdx = Math.floor(rand() * 5);
      px = 0.45 + rand() * 1.85;
      py = 0.7 - lineIdx * 0.42;
      pz += 0.05;
    }

    browser[i3] = px + bx + (rand() - 0.5) * 0.03;
    browser[i3 + 1] = py + (rand() - 0.5) * 0.03;
    browser[i3 + 2] = pz;
  }

  return {
    count,
    chaos,
    knot,
    pulse,
    streamlines,
    browser,
    randoms,
    colorMix,
  };
}
