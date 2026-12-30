import { Request, Response } from "express";

// общая обёртка контроллера: авторизация, статус ответа и ошибки
export const handleRequest =
  (fn: (req: Request, userId: number, projectId: number) => Promise<unknown>, status = 200) =>
  async (req: Request, res: Response) => {
    try {
      const userId = req.user?.userId;
      if (!userId) return res.status(401).json({ message: "Необходима авторизация" });

      const result = await fn(req, userId, Number(req.params.projectId));
      return res.status(status).json(result);
    } catch (error) {
      const message = (error as Error).message;
      const code = /не найден/i.test(message) ? 404 : 400;
      return res.status(code).json({ message });
    }
  };
