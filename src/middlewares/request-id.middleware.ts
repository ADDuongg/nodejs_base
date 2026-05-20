import { NextFunction, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { REQUEST_ID_HEADER } from '../config';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.headers[REQUEST_ID_HEADER] as string | undefined;
  req.requestId = incoming ?? uuidv4();
  res.setHeader(REQUEST_ID_HEADER, req.requestId);
  next();
}
