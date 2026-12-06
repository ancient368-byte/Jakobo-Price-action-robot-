JAKOBO Deriv OAuth starter (demo-first)

IMPORTANT
- This is starter code, not a deployed service and not yet a working Deriv trading integration.
- Register an OAuth 2.0 app in Deriv and register the exact redirect URI configured below.
- For production, use HTTPS, a persistent session store, secure secret management, rate limiting,
  CSRF protections for app endpoints, logging that excludes secrets, and a reviewed deployment.
- Never put OAuth access tokens in browser storage or share them in chat.

Local setup
1. Install Node.js 20+.
2. Copy public/index.html into the public/ folder (already included).
3. Run: npm install express express-session dotenv
4. Copy .env.example to .env and fill in the Deriv Client ID and a long random SESSION_SECRET.
5. In Deriv's app registration, set redirect URI to exactly DERIV_REDIRECT_URI.
6. Run: node server.js
7. Open http://localhost:3000

OAuth details follow Deriv's Authorization Code + PKCE flow. The backend validates state and
exchanges the code. It holds the access token in a server-side session. The next engineering
step is implementing the current Deriv account-list/OTP/WebSocket flow and market data, then
adding strategy testing. Demo trading execution is intentionally not implemented yet.
