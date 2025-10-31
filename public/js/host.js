const socket = io();

// Timer
let timerStart = 0;
let buttonClicks = {};
const timerTitle = document.querySelector(".timer-container > span");
const timerList = document.querySelector(".timer-container > div");
const timerButton = document.getElementById("start-timer");
timerButton.addEventListener("click", () => {
  if (timerStart) {
    timerTitle.innerHTML = "<span>Timer stopped! Button clicks:</span>";
    timerStart = 0;
    timerButton.innerText = "Start Timer";
  } else {
    buttonClicks = {};
    timerTitle.innerHTML = "<span>Timer started! Button clicks:</span>";
    timerStart = Date.now();
    timerButton.innerText = "Stop Timer";
  }
});
const resetButton = document.getElementById("reset-timer");
resetButton.addEventListener("click", () => {
  buttonClicks = {};
  timerList.innerHTML = "";
  timerTitle.innerHTML = timerStart ? "<span>Timer started! Button clicks:</span>" : "<span>Click 'Start Timer' to begin!</span>";
});

// Auto block
let autoBlock = false;
let isBlocked = false;
const autoBlockButton = document.getElementById("auto-block");
autoBlockButton.addEventListener("click", () => {
  isBlocked = false;
  if (autoBlock) {
    autoBlock = false;
    socket.emit("host-unblock");
    autoBlockButton.innerText = "Auto Block";
  } else {
    autoBlock = true;
    autoBlockButton.innerText = "Unblock";
  }
});

socket.on("connect", () => {
  console.log("Connected to the socket server!");
  const urlParams = new URLSearchParams(window.location.search);
  const pin = urlParams.get("session");
  if (pin) {
    socket.emit("join-room", { pin, host: true });
    document.getElementById("session-pin").innerText = pin;
    return;
  }
  socket.emit("create-room");
});

socket.on("room-created", (data) => {
  const url = new URL(window.location.href);
  console.log("Room created with pin:", data.pin);
  url.searchParams.set("session", data.pin);
  window.history.replaceState(null, null, url);
  document.getElementById("session-pin").innerText = data.pin;
});

socket.on("room-not-found", () => {
  console.error("Room not found!");
  window.location.href = "/";
});

socket.on("client-joined", (data) => {
  const buttonDisplay = document.getElementById("button-display");
  buttonDisplay.innerHTML += `<div id="client-${data.id}" class="client-button" style="background-color: #${data.color}; border-color: red;"><span>#${data.id}</span></div>`;
  console.log("Client joined as:", data.id, "with color:", data.color);
});

socket.on("client-left", (data) => {
  const button = document.getElementById(`client-${data.id}`);
  button.remove();
  console.log("Client left:", data.id);
});

socket.on("client-pressed", (data) => {
  if (isBlocked) return;
  if (timerStart) {
    const time = Date.now() - timerStart;
    buttonClicks[data.id] = time;
    timerList.innerHTML += `<span>Client #${data.id}: ${time}ms</span><br/>`;
  }
  if (autoBlock) {
    isBlocked = true;
    socket.emit("host-block", { issuer: data.id });
  };
  const button = document.getElementById(`client-${data.id}`);
  button.style.borderColor = "green";
});

socket.on("client-released", (data) => {
  const button = document.getElementById(`client-${data.id}`);
  button.style.borderColor = "red";
});

socket.on("disconnect", () => {
  console.error("Disconnected from press.it socket server!");
});
