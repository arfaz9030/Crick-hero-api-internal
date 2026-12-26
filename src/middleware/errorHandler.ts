import type { NextFunction, Request, Response } from 'express';
import {
  IllegalArgumentError,
  MatchNotFoundException,
  MobileAlreadyVerifiedException,
  NoSuchElementError,
  OtpExpiredException,
  OtpMismatchException,
  OtpNotFoundException,
  ProfileNotFoundException,
  UserNotVerifiedException,
  ValidationError,
} from '../errors.js';
import type { APIResponse } from '../types.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const timestamp = new Date().toISOString();

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      timestamp,
      status: 400,
      error: 'Bad Request',
      message: 'Invalid request body. Please provide valid JSON (gender must be MALE or FEMALE).',
    });
    return;
  }

  if (err instanceof MatchNotFoundException) {
    const body: APIResponse = {
      timestamp,
      status: 404,
      error: 'Not Found',
      message: err.message,
      validationErrors: null,
    };
    res.status(404).json(body);
    return;
  }

  if (err instanceof ValidationError) {
    const body: APIResponse = {
      timestamp,
      status: 400,
      error: 'Validation Failed',
      message: 'Invalid request data',
      validationErrors: err.validationErrors,
    };
    res.status(400).json(body);
    return;
  }

  if (err instanceof OtpNotFoundException) {
    res.status(404).type('text/plain').send(err.message);
    return;
  }

  if (
    err instanceof OtpExpiredException ||
    err instanceof OtpMismatchException ||
    err instanceof MobileAlreadyVerifiedException
  ) {
    res.status(400).type('text/plain').send(err.message);
    return;
  }

  if (err instanceof IllegalArgumentError) {
    res.status(400).json({
      timestamp,
      message: err.message,
    });
    return;
  }

  if (err instanceof UserNotVerifiedException) {
    res.status(403).json({
      timestamp,
      message: err.message,
    });
    return;
  }

  if (err instanceof ProfileNotFoundException || err instanceof NoSuchElementError) {
    res.status(404).json({
      timestamp,
      message: err.message,
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';
  const body: APIResponse = {
    timestamp,
    status: 500,
    error: 'Internal Server Error',
    message,
    validationErrors: null,
  };
  res.status(500).json(body);
}
