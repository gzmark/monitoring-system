import { io } from "socket.io-client";
import { SOCKET_URL } from "@/utils/config";

export function createSocket() {
  return io(SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
  });
}
