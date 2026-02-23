import { Router } from 'express';

export const v1Routes = Router();

v1Routes.get('/', (_request, response) => {
  response.status(200).json({
    message: 'aurora-gateway API v1',
  });
});
