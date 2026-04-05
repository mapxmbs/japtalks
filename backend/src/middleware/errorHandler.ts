import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

interface CustomError extends Error {
  statusCode?: number;
  code?: string;
}

export const errorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  let error = { ...err };
  error.message = err.message;

  // Log do erro
  logger.error(`Erro: ${err.message}`, {
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Erro de validação do Mongoose
  if (err.name === 'ValidationError') {
    const message = Object.values(err).map((val: any) => val.message);
    error = {
      name: 'ValidationError',
      message: message.join(', '),
      statusCode: 400
    };
  }

  // Erro de duplicata (código 11000 do MongoDB)
  if (err.code === '11000') {
    const message = 'Recurso duplicado';
    error = {
      name: 'DuplicateError',
      message,
      statusCode: 400
    };
  }

  // Erro de cast inválido
  if (err.name === 'CastError') {
    const message = 'Recurso não encontrado';
    error = {
      name: 'CastError',
      message,
      statusCode: 404
    };
  }

  // Erro de JWT
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token inválido';
    error = {
      name: 'JsonWebTokenError',
      message,
      statusCode: 401
    };
  }

  // Erro de JWT expirado
  if (err.name === 'TokenExpiredError') {
    const message = 'Token expirado';
    error = {
      name: 'TokenExpiredError',
      message,
      statusCode: 401
    };
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Erro interno do servidor'
  });
};
