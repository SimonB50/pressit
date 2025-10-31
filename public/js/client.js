const socket = io();

socket.on("connect", () => {
  console.log("Connected to press.it socket server!");
  const urlParams = new URLSearchParams(window.location.search);
  const pin = urlParams.get("session");
  socket.emit("join-room", { pin });
});

socket.on("room-not-found", () => {
  console.error("Room not found!");
  window.location.href = "/";
});

let internalId = 0;
socket.on("room-joined", (data) => {
  console.log("Joined room with pin:", data.pin);
  const sessionPin = document.getElementById("session-pin");
  internalId = data.id;
  sessionPin.innerText = `#${data.id}`;
  document.body.style.backgroundColor = `#${data.color}`;
  ["pointerdown"].forEach((ev) => {
    console.debug("Adding event listener for:", ev);
    window.addEventListener(ev, (data) => {
      console.debug("Emitting press event!");
      socket.emit("client-press");
    });
  });
  ["pointerup", "pointercancel"].forEach((ev) => {
    console.debug("Adding event listener for:", ev);
    window.addEventListener(ev, (data) => {
      console.debug("Emitting release event!");
      socket.emit("client-release");
    });
  });
});

socket.on("host-blocked", (data) => {
  const xSymbol = document.createElement("div");
  xSymbol.id = "screen-block";
  xSymbol.style.backgroundColor = data.issuer == internalId ? "green" : "red";
  xSymbol.innerHTML = `<h1 style="color: white;">${data.issuer == internalId ? "Selected" : "Blocked"}</h1>`;
  document.body.appendChild(xSymbol);
  console.debug("Host has blocked client presses!");
});

socket.on("host-unblocked", () => {
  const xSymbol = document.getElementById("screen-block");
  xSymbol.remove();
  console.debug("Host has unblocked client presses!");
});

socket.on("disconnect", () => {
  console.error("Disconnected from press.it socket server!");
});
