import rateLimit from "express-rate-limit"
import { config } from "../config.js"

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: config.rateLimitPerMinute,
  standardHeaders: true,
  legacyHeaders: false,
})
