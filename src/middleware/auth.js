const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { AppError, asyncHandler } = require("./errorHandler");

function createAuthMiddleware({ jwtSecret, jwtExpiresIn }) {
  function signToken(user) {
    return jwt.sign(
      { sub: user._id.toString(), role: user.role, email: user.email },
      jwtSecret,
      { expiresIn: jwtExpiresIn }
    );
  }

  function extractToken(req) {
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      return authHeader.slice(7).trim();
    }
    const cookieHeader = req.headers.cookie || "";
    const match = cookieHeader.match(/(?:^|;\s*)vjf_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : "";
  }

  const optionalAuth = asyncHandler(async (req, _res, next) => {
    const token = extractToken(req);
    if (!token) return next();
    try {
      const payload = jwt.verify(token, jwtSecret);
      const user = await User.findById(payload.sub).select("-passwordHash").lean();
      if (user && user.isActive) {
        req.user = user;
      }
    } catch {
      // Invalid/expired token treated as unauthenticated for optionalAuth.
    }
    next();
  });

  const requireAuth = asyncHandler(async (req, _res, next) => {
    const token = extractToken(req);
    if (!token) {
      throw new AppError("Authentication required. Please log in.", 401);
    }
    let payload;
    try {
      payload = jwt.verify(token, jwtSecret);
    } catch {
      throw new AppError("Session expired or invalid. Please log in again.", 401);
    }
    const user = await User.findById(payload.sub).select("-passwordHash").lean();
    if (!user || !user.isActive) {
      throw new AppError("Account is unavailable or suspended.", 403);
    }
    req.user = user;
    next();
  });

  function requireRole(...roles) {
    return (req, _res, next) => {
      if (!req.user || !roles.includes(req.user.role)) {
        return next(new AppError("You do not have permission to access this resource.", 403));
      }
      next();
    };
  }

  return { signToken, optionalAuth, requireAuth, requireRole };
}

module.exports = { createAuthMiddleware };
