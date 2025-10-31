const joinClient = document.querySelector(".join-session > button");
const sessionId = document.querySelector(".join-session > input");
joinClient.addEventListener("click", () => {
  window.location.href = `/client?session=${sessionId.value}`;
});