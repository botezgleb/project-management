import api from "@/shared/api/api";

export const loginApi = async (email: string, password: string) => {
  const response = await api.post("/auth/login", { email, password });

  return {
    accessToken: response.data.accessToken,
    user: response.data.user,
  };
};

export const registerApi = async (
  email: string,
  password: string,
  name: string,
) => {
  const response = await api.post("/auth/register", { email, password, name });

  return {
    accessToken: response.data.accessToken,
    user: response.data.user,
  };
};

export const refreshApi = async () => {
  const response = await api.post("/auth/refresh", {});
  return {
    accessToken: response.data.accessToken,
    user: response.data.user,
  };
};
