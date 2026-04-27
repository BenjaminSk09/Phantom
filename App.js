import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
} from "react-native";
import Slider from "@react-native-community/slider";
import Hand2D from "./Hand2D";
 
let btDevice = null;
 
async function sendBluetooth(cmd) {
  try {
    if (btDevice) await btDevice.write(cmd + "\n");
    console.log("BT CMD:", cmd);
  } catch (e) {
    console.warn("BT error:", e);
  }
}
 
const FINGER_LABELS = {
  thumb:  "Pulgar",
  index:  "Índice",
  middle: "Medio",
  ring:   "Anular",
  pinky:  "Meñique",
};
 
const GESTURES = [
  { label: "✌️ Paz",   values: { thumb: 65, index: 0,  middle: 0,  ring: 80, pinky: 80 } },
  { label: "👊 Puño",  values: { thumb: 50, index: 88, middle: 90, ring: 88, pinky: 82 } },
  { label: "👆 Punto", values: { thumb: 55, index: 0,  middle: 88, ring: 88, pinky: 82 } },
  { label: "🤙 Llama", values: { thumb: 0,  index: 85, middle: 85, ring: 85, pinky: 0  } },
];
 
export default function App() {
  const [fingers, setFingers] = useState({
    thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0,
  });
  const animRefs = useRef({});
 
  const animateFinger = (name, target) => {
    if (animRefs.current[name]) clearInterval(animRefs.current[name]);
    let current = fingers[name];
 
    animRefs.current[name] = setInterval(() => {
      current += (target - current) * 0.2;
      setFingers((prev) => ({ ...prev, [name]: current }));
 
      if (Math.abs(target - current) < 0.5) {
        clearInterval(animRefs.current[name]);
        setFingers((prev) => ({ ...prev, [name]: target }));
        sendBluetooth(`${name.toUpperCase()}:${Math.round(target)}`);
      }
    }, 16);
  };
 
  const setAll = (value) =>
    Object.keys(fingers).forEach((name) => animateFinger(name, value));
 
  const applyGesture = (values) =>
    Object.entries(values).forEach(([name, val]) => animateFinger(name, val));
 
  return (
    <View style={styles.container}>
      <Text style={styles.title}>PHANTOM CONTROL</Text>
 
      <Hand2D fingers={fingers} />
 
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>FINGER CONTROL</Text>
          {Object.keys(fingers).map((name) => (
            <View key={name} style={styles.sliderRow}>
              <Text style={styles.sliderLabel}>{FINGER_LABELS[name]}</Text>
              <View style={styles.sliderWrap}>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={90}
                  step={1}
                  value={Math.round(fingers[name])}
                  minimumTrackTintColor="#00ffcc"
                  maximumTrackTintColor="#222"
                  thumbTintColor="#00ffcc"
                  onValueChange={(v) => animateFinger(name, v)}
                />
                <Text style={styles.sliderValue}>
                  {Math.round(fingers[name])}°
                </Text>
              </View>
            </View>
          ))}
        </View>
 
        <View style={styles.card}>
          <Text style={styles.cardTitle}>GLOBAL</Text>
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.btnOutline} onPress={() => setAll(0)}>
              <Text style={styles.btnOutlineText}>ABRIR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnFilled} onPress={() => setAll(90)}>
              <Text style={styles.btnFilledText}>CERRAR</Text>
            </TouchableOpacity>
          </View>
        </View>
 
        <View style={styles.card}>
          <Text style={styles.cardTitle}>GESTOS</Text>
          <View style={styles.gestureGrid}>
            {GESTURES.map((g) => (
              <TouchableOpacity
                key={g.label}
                style={styles.gestureBtn}
                onPress={() => applyGesture(g.values)}
              >
                <Text style={styles.gestureText}>{g.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
 
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#050505",
    paddingTop: Platform.OS === "ios" ? 52 : 28,
  },
  title: {
    color: "#00ffcc",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 5,
    marginBottom: 12,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, paddingBottom: 32 },
  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 14,
    padding: 16,
    marginTop: 14,
    borderWidth: 0.5,
    borderColor: "#1c1c1c",
  },
  cardTitle: {
    color: "#00ffcc",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 3,
    marginBottom: 12,
  },
  sliderRow: { marginBottom: 10 },
  sliderLabel: { color: "#666", fontSize: 12, letterSpacing: 1, marginBottom: 2 },
  sliderWrap: { flexDirection: "row", alignItems: "center" },
  slider: { flex: 1 },
  sliderValue: {
    color: "#fff", fontSize: 13, fontWeight: "600",
    width: 36, textAlign: "right",
  },
  btnRow: { flexDirection: "row", gap: 10 },
  btnOutline: {
    flex: 1, paddingVertical: 12, borderRadius: 10,
    borderWidth: 1, borderColor: "#00ffcc", alignItems: "center",
  },
  btnOutlineText: { color: "#00ffcc", fontWeight: "700", fontSize: 13, letterSpacing: 2 },
  btnFilled: {
    flex: 1, paddingVertical: 12, borderRadius: 10,
    backgroundColor: "#00ffcc", alignItems: "center",
  },
  btnFilledText: { color: "#050505", fontWeight: "700", fontSize: 13, letterSpacing: 2 },
  gestureGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  gestureBtn: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 10, backgroundColor: "#1a1a1a",
    borderWidth: 0.5, borderColor: "#2a2a2a",
  },
  gestureText: { color: "#ccc", fontSize: 13 },
});