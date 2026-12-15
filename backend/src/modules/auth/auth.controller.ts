import type { Request, Response } from 'express';
import { parseOrThrow, requireUser } from '../../lib/request.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = async (req: Request, res: Response) => {
    const input = parseOrThrow(registerSchema, req.body);
    res.status(201).json(await this.service.register(input));
  };

  login = async (req: Request, res: Response) => {
    const input = parseOrThrow(loginSchema, req.body);
    res.json(await this.service.login(input));
  };

  me = async (req: Request, res: Response) => {
    const user = requireUser(req);
    res.json(await this.service.me(user.id));
  };
}
