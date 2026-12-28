import axios from "axios";
import { setAccessToken, getAccessToken } from "../auth/tokenStorage";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_SERVER_URL ?? "http://localhost:3000"}/api`,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// одновременные 401 ждут одно обновление: refresh-токен одноразовый
let refreshing: Promise<string> | null = null;

const refreshToken = () => {
  refreshing ??= api
    .post("/auth/refresh", {})
    .then(({ data }) => data.accessToken as string)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

// 401 от входа, регистрации и самого refresh — это ответ, а не протухший токен
const NO_RETRY = ["/auth/login", "/auth/register", "/auth/refresh"];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !NO_RETRY.includes(originalRequest.url)
    ) {
      originalRequest._retry = true;

      try {
        const token = await refreshToken();

        setAccessToken(token);

        originalRequest.headers.Authorization = `Bearer ${token}`;

        return api(originalRequest);
      } catch (refreshError) {
        setAccessToken(null);

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
