import "dotenv/config"
import express from "express"
import session from "express-session"
import cookieParser from "cookie-parser"
import helmet from "helmet"
import cors from "cors"
import path from "path"
import { fileURLToPath } from "url"
import { config } from "./config.js"
import { apiLimiter } from "./middleware/rateLimit.js"
import apiRoutes from "./routes/api.js"
import adminRoutes from "./routes/admin.js"
import { query } from "./db/index.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()

// security
app.use(helmet({ contentSecurityPolicy: false }))
app.use(cors({ origin: config.corsAllowOrigin === "*" ? true : config.corsAllowOrigin, credentials: false }))
app.use(cookieParser())
app.use(
  session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
  }),
)

// views & static
app.set("view engine", "ejs")
app.set("views", path.join(__dirname, "views"))
app.use("/css", express.static(path.join(__dirname, "public/css")))
app.use("/js", express.static(path.join(__dirname, "public/js")))

// health
app.get("/health", (req, res) => res.json({ ok: true }))

// API (rate-limited)
app.use("/api", apiLimiter, apiRoutes)

// Admin (UI)
app.use(
  "/admin",
  (req, _res, next) => {
    req.app.locals.admin = req.session?.admin === true
    next()
  },
  adminRoutes,
)

// Root – redirect to admin/login
app.get("/", (req, res) => res.redirect("/admin"))

// Boot: run migrations if table missing (Render deploys run 'render.yaml' DB separately; keep safe)
const boot = async () => {
  try {
    await query("select 1") // warm
  } catch (e) {
    console.error("DB not reachable", e)
  }
}

const port = config.port
app.listen(port, () => {
  console.log(`🚀 License server running on :${port}`)
  boot()
})
