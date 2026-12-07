import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, update, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyD7rRVT91cciusDYaUS9tJFfUjBlBMk7no",
  authDomain: "fire-robot-iot.firebaseapp.com",
  databaseURL: "https://fire-robot-iot-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "fire-robot-iot",
  storageBucket: "fire-robot-iot.firebasestorage.app",
  messagingSenderId: "172622458584",
  appId: "1:172622458584:web:cd33c049ee5667da07b1ad",
  measurementId: "G-CBHQ0L20QB"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const controlRef = ref(db, "robot/control");
const sensorsRef = ref(db, "robot/sensors");
const aiRef = ref(db, "robot/ai");

let pumpState = false;
let autoMode = false;

const statusEl = document.getElementById("connection-status");
onValue(ref(db, ".info/connected"), (snap) => {
  if (snap.val() === true) {
    statusEl.textContent = "● Đã kết nối Firebase";
    statusEl.className = "status online";
  } else {
    statusEl.textContent = "● Đang kết nối Firebase...";
    statusEl.className = "status offline";
  }
});

function sendMoveCommand(cmd) {
  update(controlRef, { move: cmd });
}

document.querySelectorAll(".dpad-btn").forEach((btn) => {
  const cmd = btn.dataset.cmd;
  btn.addEventListener("mousedown", () => sendMoveCommand(cmd));
  btn.addEventListener("mouseup", () => { if (cmd !== "STOP") sendMoveCommand("STOP"); });
  btn.addEventListener("mouseleave", () => { if (cmd !== "STOP") sendMoveCommand("STOP"); });
});

const keyMap = {
  ArrowUp: "FORWARD", w: "FORWARD", W: "FORWARD",
  ArrowDown: "BACKWARD", s: "BACKWARD", S: "BACKWARD",
  ArrowLeft: "LEFT", a: "LEFT", A: "LEFT",
  ArrowRight: "RIGHT", d: "RIGHT", D: "RIGHT",
  " ": "STOP"
};
let activeKey = null;

window.addEventListener("keydown", (e) => {
  if (keyMap[e.key] && activeKey !== e.key) {
    activeKey = e.key;
    sendMoveCommand(keyMap[e.key]);
  }
});

window.addEventListener("keyup", (e) => {
  if (keyMap[e.key]) {
    activeKey = null;
    sendMoveCommand("STOP");
  }
});

const speedSlider = document.getElementById("motor-speed");
const speedVal = document.getElementById("speed-val");
speedSlider.addEventListener("input", () => {
  speedVal.textContent = speedSlider.value;
  update(controlRef, { speed: Number(speedSlider.value) });
});

// Góc vòi phun 180 độ
const nozzleSlider = document.getElementById("nozzle-angle");
const nozzleVal = document.getElementById("nozzle-val");
nozzleSlider.addEventListener("input", () => {
  nozzleVal.textContent = `${nozzleSlider.value}°`;
  update(controlRef, { nozzle: Number(nozzleSlider.value) });
});

// Góc camera AI 360 độ
const camAngleSlider = document.getElementById("cam-angle");
const camAngleVal = document.getElementById("cam-angle-val");
camAngleSlider.addEventListener("input", () => {
  camAngleVal.textContent = `${camAngleSlider.value}°`;
  update(controlRef, { camera_angle: Number(camAngleSlider.value) });
});

const btnPump = document.getElementById("btn-pump");
btnPump.addEventListener("click", () => {
  pumpState = !pumpState;
  btnPump.textContent = pumpState ? "🚒 ĐANG PHUN NƯỚC (ON)" : "🚒 BẬT BƠM PHUN NƯỚC (OFF)";
  btnPump.classList.toggle("active", pumpState);
  update(controlRef, { pump: pumpState ? 1 : 0 });
});

const btnMode = document.getElementById("btn-mode");
btnMode.addEventListener("click", () => {
  autoMode = !autoMode;
  btnMode.textContent = autoMode ? "🤖 CHẾ ĐỘ: TỰ ĐỘNG DÒ LỬA" : "🤖 CHẾ ĐỘ: THỦ CÔNG";
  btnMode.classList.toggle("auto", autoMode);
  update(controlRef, { mode: autoMode ? "AUTO" : "MANUAL" });
});

document.getElementById("btn-update-cam").addEventListener("click", () => {
  const newUrl = document.getElementById("stream-url-input").value.trim();
  if (newUrl) {
    document.getElementById("camera-stream").src = newUrl;
  }
});

onValue(sensorsRef, (snapshot) => {
  const data = snapshot.val();
  if (!data) return;
  document.getElementById("temp-val").textContent = `${data.temperature ?? "--"} °C`;

  const gasCard = document.getElementById("gas-card");
  const gasVal = document.getElementById("gas-val");
  const gasLevel = data.gas ?? 0;
  if (gasLevel > 400) {
    gasCard.classList.add("gas-danger");
    gasVal.textContent = `⚠️ CẢNH BÁO (${gasLevel})`;
  } else {
    gasCard.classList.remove("gas-danger");
    gasVal.textContent = `An toàn (${gasLevel})`;
  }
});

onValue(aiRef, (snapshot) => {
  const data = snapshot.val();
  if (!data) return;
  const alertBox = document.getElementById("ai-alert-box");
  const statusText = document.getElementById("ai-person-status");
  if (data.person_detected === true) {
    alertBox.className = "alert-box danger";
    statusText.textContent = `🚨 PHÁT HIỆN NGƯỜI (${data.count ?? 1})`;
  } else {
    alertBox.className = "alert-box safe";
    statusText.textContent = "Chưa phát hiện người";
  }
});