export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.name === 'ZodError') {
    return res.status(400).json({ message: 'Input tidak valid', errors: error.flatten() });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON tidak valid' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Ukuran request melebihi batas 16 KB' });
  }
  if (error.code === 'P2002') {
    return res.status(409).json({ message: 'Data unik sudah terdaftar' });
  }
  if (error.code === 'P2025') {
    return res.status(404).json({ message: 'Data tidak ditemukan' });
  }

  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500;
  if (status === 500) console.error(error);
  return res.status(status).json({
    message: status === 500 ? 'Gangguan server' : error.message,
  });
}
