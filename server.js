// JAKOBO Deriv OAuth starter backend
// Node 20+
// npm install express express-session dotenv
// Configure .env from .env.example, then: node server.js
const express = require('express');
const session = require('express-session');
const crypto = require('crypto');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(session({
  name: 'jakobo.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 15*60*1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));

const b64url = b => Buffer.from(b).toString('base64').replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
app.post('/oauth/start', (req,res) => {
  const clientId = String(req.body.client_id || '').trim();
  if (!clientId || clientId !== process.env.DERIV_CLIENT_ID) return res.status(400).json({error:'Client ID does not match server configuration.'});
  const verifier = b64url(crypto.randomBytes(48));
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  const state = crypto.randomBytes(24).toString('hex');
  req.session.pkceVerifier = verifier;
  req.session.oauthState = state;
  const redirectUri = process.env.DERIV_REDIRECT_URI;
  const url = new URL('https://auth.deriv.com/oauth2/auth');
  url.search = new URLSearchParams({
    response_type:'code', client_id:clientId, redirect_uri:redirectUri,
    scope:'trade', state, code_challenge:challenge, code_challenge_method:'S256'
  }).toString();
  res.json({authorization_url:url.toString()});
});
app.get('/oauth/callback', async (req,res) => {
  const {code,state,error} = req.query;
  if(error) return res.status(400).send('Deriv authorization was cancelled or denied. You may close this page.');
  if(!code || !state || state !== req.session.oauthState || !req.session.pkceVerifier)
    return res.status(400).send('OAuth state validation failed. Restart the connection from JAKOBO.');
  try {
    const body = new URLSearchParams({
      grant_type:'authorization_code', client_id:process.env.DERIV_CLIENT_ID,
      code:String(code), code_verifier:req.session.pkceVerifier,
      redirect_uri:process.env.DERIV_REDIRECT_URI
    });
    const tokenRes = await fetch('https://auth.deriv.com/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
    const data = await tokenRes.json();
    if(!tokenRes.ok || !data.access_token) throw new Error('Token exchange failed');
    req.session.derivAccessToken = data.access_token;
    req.session.tokenExpiresAt = Date.now() + Number(data.expires_in || 0)*1000;
    delete req.session.pkceVerifier; delete req.session.oauthState;
    res.redirect('/');
  } catch(e) { res.status(502).send('Could not complete secure Deriv token exchange. Please restart authorization.'); }
});
app.get('/api/session',(req,res)=>res.json({connected:!!req.session.derivAccessToken && Date.now()<req.session.tokenExpiresAt, mode:'demo'}));
app.post('/api/disconnect',(req,res)=>{delete req.session.derivAccessToken;delete req.session.tokenExpiresAt;res.json({disconnected:true});});

// Next implementation step: use the server-held bearer token to request a demo
// WebSocket OTP from Deriv's authenticated account endpoint. Never expose the
// bearer token to browser JavaScript. Keep the real-account WebSocket endpoint
// unavailable in this demo-first build.
app.listen(process.env.PORT || 3000,()=>console.log('JAKOBO server listening'));
