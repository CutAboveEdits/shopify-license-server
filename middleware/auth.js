import { config } from "../config.js"

export function ensureAdmin(req, res, next) {
  if (req.session?.admin === true) return next()
  return res.redirect("/admin/login")
}

export function adminLogin(email, password) {
  return email === config.adminEmail && password === config.adminPassword
}
