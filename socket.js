import { Socket, Server } from "socket.io";

const rooms = {};

/** @param {Socket} socket */
const createRoom = async (socket) => {
  const pin = Math.floor(Math.random() * 900000) + 100000;
  if (rooms[pin]) return createRoom();
  rooms[pin] = { pin, hosts: [socket], clients: [] };
  await socket.join(pin.toString());
  return pin.toString();
};

/** @param {Server} io */
const handleSocket = async (io) => {
  /** @param {Socket} socket */
  io.on("connection", (socket) => {
    console.log(`Socket with ID ${socket.id} connected!`);

    socket.on("create-room", async (data) => {
      const pin = await createRoom(socket);
      socket.emit("room-created", { pin });
      console.info(`Room with pin ${pin} has been created!`);
    });

    socket.on("join-room", async (data) => {
      if (!rooms[data.pin]) return socket.emit("room-not-found");
      await socket.join(data.pin.toString());
      switch (data.host) {
        case true: {
          rooms[data.pin].hosts.push(socket);
          socket.emit("room-joined", {
            id: "host",
            pin: data.pin,
          });
          for (const client of rooms[data.pin].clients) {
            socket.emit("client-joined", {
              id: client.id,
              color: client.color,
            });
          }
          console.debug(
            `Socket with ID ${socket.id} joined room with pin ${data.pin} as #host!`
          );
          break;
        }
        default: {
          const internalId =
            rooms[data.pin].clients[rooms[data.pin].clients.length - 1]?.id +
              1 || 1;
          const randomColor = Math.floor(Math.random() * 16777215).toString(16);
          rooms[data.pin].clients.push({
            id: internalId,
            socket: socket,
            color: randomColor,
          });
          socket.emit("room-joined", {
            id: internalId,
            pin: data.pin,
            color: randomColor,
          });
          io.to(data.pin.toString()).emit("client-joined", {
            id: internalId,
            color: randomColor,
          });
          console.debug(
            `Socket with ID ${socket.id} joined room with pin ${data.pin} as #${internalId}!`
          );
          break;
        }
      }
    });

    socket.on("client-press", async () => {
      const pin = Object.keys(rooms).find((key) =>
        rooms[key].clients.some((client) => client.socket === socket)
      );
      if (!pin) return;
      const internalId = rooms[pin].clients.find(
        (client) => client.socket === socket
      ).id;
      if (!internalId) return;
      io.to(pin).emit("client-pressed", { id: internalId });
    });

    socket.on("client-release", async () => {
      const pin = Object.keys(rooms).find((key) =>
        rooms[key].clients.some((client) => client.socket === socket)
      );
      const internalId = Object.values(rooms)
        .find((room) => room.clients.some((client) => client.socket === socket))
        .clients.find((client) => client.socket === socket).id;
      io.to(pin).emit("client-released", { id: internalId });
    });

    socket.on("host-block", async (data) => {
      const pin = Object.keys(rooms).find((key) =>
        rooms[key].hosts.includes(socket)
      );
      if (!pin) return;
      io.to(pin).emit("host-blocked", { issuer: data.issuer });
    });

    socket.on("host-unblock", async () => {
      const pin = Object.keys(rooms).find((key) =>
        rooms[key].hosts.includes(socket)
      );
      if (!pin) return;
      io.to(pin).emit("host-unblocked");
    });

    socket.on("disconnect", () => {
      console.debug(`Socket with ID ${socket.id} disconnected!`);
      const internalId = rooms[
        Object.keys(rooms).find((key) =>
          rooms[key].clients.some((client) => client.socket === socket)
        )
      ]?.clients?.find((client) => client.socket === socket)?.id;
      const pin = Object.keys(rooms).find(
        (key) =>
          rooms[key].hosts.includes(socket) ||
          rooms[key].clients.some((client) => client.id === internalId)
      );
      if (!pin) return;
      if (Object.values(rooms).some((room) => room.hosts.includes(socket))) {
        rooms[pin].hosts = rooms[pin].hosts.filter((host) => host !== socket);
        rooms[pin].clients = rooms[pin].clients.filter(
          (client) => client.socket !== socket
        );
        if (!rooms[pin].hosts.length && !rooms[pin].clients.length) {
          delete rooms[pin];
          console.info(`Room with pin ${pin} has been deleted!`);
        }
      } else {
        rooms[pin].clients = rooms[pin].clients.filter(
          (client) => client.socket !== socket
        );
        io.to(pin).emit("client-left", { id: internalId });
      }
    });
  });
};
export default handleSocket;
