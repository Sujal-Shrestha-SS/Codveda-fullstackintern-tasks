
exports.notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
};

exports.errorHandler = (err, req, res, next) => {
  
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }

  const status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  const body = { error: err.message };
  if (err.details) body.details = err.details;
  if (process.env.NODE_ENV !== "production" && status === 500) body.stack = err.stack;

  res.status(status).json(body);
};