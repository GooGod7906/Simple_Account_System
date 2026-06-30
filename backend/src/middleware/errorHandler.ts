import { Request, Response, NextFunction } from "express";
import { serverError } from "../utils/response";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error("Unhandled error:", err);
  return serverError(res);
}
