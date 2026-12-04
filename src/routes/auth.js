const express = require("express");
const bcrypt = require("bcryptjs");
const { User, StudentProfile, CompanyProfile, Notification } = require("../models");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createAuthRouter({ auth, rateLimiter }) {
  const router = express.Router();

  async function buildSessionPayload(user) {
    let profile = null;
    if (user.role === "student") {
      profile = await StudentProfile.findOne({ userId: user._id }).lean();
    } else if (user.role === "company") {
      profile = await CompanyProfile.findOne({ userId: user._id }).lean();
    }
    return {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
      profile,
    };
  }

  router.post(
    "/register",
    rateLimiter,
    asyncHandler(async (req, res) => {
      const name = String(req.body?.name || "").trim();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      const role = req.body?.role === "company" ? "company" : "student";

      if (name.length < 2 || name.length > 100) {
        throw new AppError("Full name must be between 2 and 100 characters.", 400);
      }
      if (!EMAIL_RE.test(email)) {
        throw new AppError("Please enter a valid email address.", 400);
      }
      if (password.length < 6) {
        throw new AppError("Password must be at least 6 characters long.", 400);
      }

      const existing = await User.findOne({ email }).lean();
      if (existing) {
        throw new AppError("An account with this email already exists.", 409);
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email, passwordHash, role });

      if (role === "student") {
        await StudentProfile.create({
          userId: user._id,
          headline: String(req.body?.headline || "Job Seeker & Student").slice(0, 160),
          location: String(req.body?.location || "").slice(0, 100),
        });
        await Notification.create({
          userId: user._id,
          title: "Welcome to Virtual Job Fair!",
          message: "Upload your PDF or DOCX resume to unlock AI scoring and personalized job matches.",
          type: "info",
        });
      } else {
        const companyName = String(req.body?.companyName || `${name} Technologies`).trim().slice(0, 120);
        await CompanyProfile.create({
          userId: user._id,
          name: companyName,
          industry: String(req.body?.industry || "Technology").slice(0, 80),
          location: String(req.body?.location || "Bengaluru").slice(0, 80),
          tagline: String(req.body?.tagline || "Hiring top emerging talent").slice(0, 180),
          verificationStatus: "pending",
        });
        await Notification.create({
          userId: user._id,
          title: "Company Account Created",
          message: "Your company profile is pending admin verification. You can prepare job drafts now.",
          type: "info",
        });
      }

      const token = auth.signToken(user);
      res.cookie("vjf_token", token, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 7 * 24 * 3600 * 1000,
      });

      const session = await buildSessionPayload(user);
      res.status(201).json({ token, ...session });
    })
  );

  router.post(
    "/login",
    rateLimiter,
    asyncHandler(async (req, res) => {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");

      if (!EMAIL_RE.test(email) || !password) {
        throw new AppError("Email and password are required.", 400);
      }

      const user = await User.findOne({ email });
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        throw new AppError("Invalid email or password.", 401);
      }
      if (!user.isActive) {
        throw new AppError("This account has been suspended by an administrator.", 403);
      }

      const token = auth.signToken(user);
      res.cookie("vjf_token", token, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 7 * 24 * 3600 * 1000,
      });

      const session = await buildSessionPayload(user);
      res.json({ token, ...session });
    })
  );

  router.post("/logout", (_req, res) => {
    res.clearCookie("vjf_token");
    res.json({ ok: true });
  });

  router.get(
    "/me",
    auth.requireAuth,
    asyncHandler(async (req, res) => {
      const session = await buildSessionPayload(req.user);
      res.json(session);
    })
  );

  return router;
}

module.exports = { createAuthRouter };
