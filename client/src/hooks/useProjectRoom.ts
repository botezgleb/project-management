import { useEffect } from "react";
import { socket } from "../socket/socket";
import { getAccessToken } from "../services/auth/tokenStorage";

// подписка на обновления проекта; сервер пускает только участников
export const useProjectRoom = (projectId: number) => {
  useEffect(() => {
    let timer: number | undefined;
    let active = true;

    const join = (attempt = 0) => {
      socket.emit("join-project", projectId, getAccessToken(), (ok: boolean) => {
        // токен мог протухнуть — ждём, пока его обновит HTTP-клиент
        if (!ok && active && attempt < 3) {
          timer = window.setTimeout(() => join(attempt + 1), 1500);
        }
      });
    };
    const handleConnect = () => join();

    // до подключения join отправит сам обработчик connect
    if (socket.connected) join();
    socket.on("connect", handleConnect);

    return () => {
      active = false;
      window.clearTimeout(timer);
      socket.off("connect", handleConnect);
      socket.emit("leave-project", projectId);
    };
  }, [projectId]);
};
