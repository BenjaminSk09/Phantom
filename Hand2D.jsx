import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Path, Circle, Line, Defs, LinearGradient, Stop } from "react-native-svg";

const W = 320;
const H = 260;
const DEG = Math.PI / 180;
const RX = 25 * DEG; // Ligero ajuste de inclinación
const RY = -10 * DEG;

function project(x, y, z) {
  const y2 = y * Math.cos(RX) - z * Math.sin(RX);
  const z2 = y * Math.sin(RX) + z * Math.cos(RX);
  const x2 = x * Math.cos(RY) + z2 * Math.sin(RY);
  const z3 = -x * Math.sin(RY) + z2 * Math.cos(RY);
  const fov = 350;
  const scale = fov / (fov + z3);
  return {
    sx: W / 2 + x2 * scale,
    sy: H / 2 + y2 * scale - 10,
    scale,
  };
}

// AJUSTE ANATÓMICO: El meñique y el pulgar están más abajo
const FINGER_DEFS = {
  thumb:  { base: [-55, 10, 5],  lens: [28, 22, 18], maxBend: 60, initAngle: -35, bendDist: [0.4, 0.4, 0.2], width: 10,  isThumb: true  },
  index:  { base: [-32, -42, 0], lens: [32, 24, 18], maxBend: 90, initAngle: -90, bendDist: [0.5, 0.3, 0.2], width: 8.5, isThumb: false },
  middle: { base: [2,   -48, 0], lens: [36, 28, 20], maxBend: 90, initAngle: -90, bendDist: [0.5, 0.3, 0.2], width: 9,   isThumb: false },
  ring:   { base: [30,  -44, 0], lens: [32, 24, 18], maxBend: 90, initAngle: -90, bendDist: [0.5, 0.3, 0.2], width: 8,   isThumb: false },
  pinky:  { base: [54,  -28, 0], lens: [24, 18, 14], maxBend: 85, initAngle: -85, bendDist: [0.5, 0.3, 0.2], width: 7,   isThumb: false },
};

function getFingerPoints(def, angleDeg) {
  const t = angleDeg / 90;
  let [cx, cy, cz] = def.base;
  let currentAngle = def.initAngle;
  const pts = [[cx, cy, cz]];
  for (let i = 0; i < 3; i++) {
    const segBend = def.maxBend * t * def.bendDist[i];
    currentAngle += segBend;
    const rad = currentAngle * DEG;
    const len = def.lens[i];
    if (def.isThumb) {
      cx += Math.cos(rad) * len;
      cy += Math.sin(rad) * len;
      cz += t * 15; // Más profundidad en el pulgar
    } else {
      cy += Math.cos(rad) * len;
      cz -= Math.sin(rad) * len * 0.8;
    }
    pts.push([cx, cy, cz]);
  }
  return pts;
}

function buildOrganicSegments(pts2d, width) {
  const segments = [];
  for (let i = 0; i < pts2d.length - 1; i++) {
    const p0 = pts2d[i];
    const p1 = pts2d[i + 1];
    // Estrechamiento gradual de la falange
    const w0 = width * p0.scale * (1 - i * 0.12);
    const w1 = width * p1.scale * (1 - (i + 1) * 0.12);
    const dx = p1.sx - p0.sx;
    const dy = p1.sy - p0.sy;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx0 = (-dy / len) * w0;
    const ny0 = (dx / len) * w0;
    const nx1 = (-dy / len) * w1;
    const ny1 = (dx / len) * w1;
    
    // Curva de Bézier simple para redondear las falanges
    const d = `M ${p0.sx + nx0} ${p0.sy + ny0} 
               L ${p1.sx + nx1} ${p1.sy + ny1} 
               A ${w1} ${w1} 0 0 1 ${p1.sx - nx1} ${p1.sy - ny1}
               L ${p0.sx - nx0} ${p0.sy - ny0} Z`;
    segments.push(d);
  }
  return segments;
}

export default function Hand2D({ fingers }) {
  const [angles, setAngles] = useState({ thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 });
  const targetRef = useRef({ thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 });
  const anglesRef = useRef({ thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 });
  const rafRef = useRef(null);

  useEffect(() => { if (fingers) targetRef.current = fingers; }, [fingers]);

  useEffect(() => {
    const animate = () => {
      const target = targetRef.current;
      let changed = false;
      const next = { ...anglesRef.current };
      Object.keys(next).forEach((k) => {
        const diff = (target[k] || 0) - next[k];
        if (Math.abs(diff) > 0.1) {
          next[k] += diff * 0.2;
          changed = true;
        } else { next[k] = target[k] || 0; }
      });
      if (changed) {
        anglesRef.current = next;
        setAngles({ ...next });
      }
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // PALMA REDONDEADA: Usando curvas en lugar de líneas rectas
  const p0 = project(-60, 25, 0);
  const p1 = project(60, 25, 0);
  const p2 = project(58, -35, 0);
  const p3 = project(0, -48, 2);
  const p4 = project(-58, -35, 0);

  const palmPath = `M ${p0.sx} ${p0.sy} 
                    Q ${p1.sx} ${p1.sy} ${p1.sx} ${p1.sy}
                    L ${p2.sx} ${p2.sy}
                    Q ${p3.sx} ${p3.sy} ${p4.sx} ${p4.sy} Z`;

  const fingerNames = ["thumb", "index", "middle", "ring", "pinky"];
  const allFingerData = fingerNames.map((name) => {
    const def = FINGER_DEFS[name];
    const pts3d = getFingerPoints(def, angles[name]);
    const pts2d = pts3d.map((p) => project(p[0], p[1], p[2]));
    const segments = buildOrganicSegments(pts2d, def.width);
    const avgZ = pts3d.reduce((s, p) => s + p[2], 0) / pts3d.length;
    return { name, segments, pts2d, def, avgZ };
  });

  allFingerData.sort((a, b) => b.avgZ - a.avgZ);

  return (
    <View style={styles.container}>
      <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <LinearGradient id="skinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#8d7a66" />
            <Stop offset="100%" stopColor="#5a4a38" />
          </LinearGradient>
        </Defs>
        
        {/* Palma y Muñeca con gradiente */}
        <Path d={palmPath} fill="url(#skinGrad)" stroke="#3a2a1a" strokeWidth="1" />

        {allFingerData.map(({ name, segments, pts2d, def }) => (
          <React.Fragment key={name}>
            {segments.map((d, i) => (
              <Path key={i} d={d} fill="#7a6a58" stroke="#3a2a1a" strokeWidth="0.5" />
            ))}
            {/* Puntas de los dedos redondeadas */}
            <Circle
              cx={pts2d[pts2d.length-1].sx}
              cy={pts2d[pts2d.length-1].sy}
              r={(def.width * pts2d[pts2d.length-1].scale * 0.45)}
              fill="#5a4a38"
            />
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    backgroundColor: "#0a0a0a",
    borderRadius: 20,
    paddingVertical: 10,
  },
});