const HttpError = require("../utils/HttpError");


exports.notFound = (req, res, next) => {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};


exports.errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  let details = err.details;

  if (err.type === "entity.parse.failed") {
    
    status = 400;
    message = "Invalid JSON in request body";
  } else if (err.name === "ValidationError") {
    
    status = 400;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => e.message);
  } else if (err.name === "CastError") {
    
    status = 400;
    message = `Invalid value for ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
   
    status = 409;
    message = `Duplicate value for: ${Object.keys(err.keyValue || {}).join(", ")}`;
  }

  const body = { error: message };
  if (details) body.details = details;
  if (status === 500 && process.env.NODE_ENV !== "production") body.stack = err.stack;

  res.status(status).json(body);
};