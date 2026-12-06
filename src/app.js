require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const db = require('./config/db');
const api = require('./routes/api');

const app=express();
const port=Number(process.env.PORT||3000);
app.disable('x-powered-by');
app.use(helmet({contentSecurityPolicy:false}));
app.use(express.json({limit:'1mb'}));
app.use(express.urlencoded({extended:false,limit:'1mb'}));
app.use(rateLimit({windowMs:15*60*1000,max:300,standardHeaders:true,legacyHeaders:false}));
const sessionOptions={
  host:process.env.DB_HOST||'localhost', port:Number(process.env.DB_PORT||3306),
  user:process.env.DB_USER, password:process.env.DB_PASSWORD, database:process.env.DB_NAME||'soundmindset',
  createDatabaseTable:true, clearExpired:true, checkExpirationInterval:15*60*1000, expiration:8*60*60*1000
};
app.use(session({
  name:'soundmindset.sid', secret:process.env.SESSION_SECRET||'development-only-change-me',
  store:new MySQLStore(sessionOptions), resave:false, saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:8*60*60*1000}
}));
app.use('/api',api);
app.use(express.static(path.join(__dirname,'../../frontend')));
app.get('/admin',(req,res)=>{
  res.set('Cache-Control','no-store');
  res.sendFile(path.join(__dirname,'../../frontend/admin/dashboard.html'));
});
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'../../frontend/index.html')));

async function seedAdmin(){
  const email=(process.env.ADMIN_EMAIL||'admin@soundmindset.local').toLowerCase();
  const password=process.env.ADMIN_PASSWORD||'ChangeThisAdminPassword123!';
  const name=process.env.ADMIN_NAME||'SoundMind Administrator';
  const [admins]=await db.query("SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='admin' LIMIT 1");
  if(admins.length)return;
  const [existing]=await db.query('SELECT id FROM users WHERE email=?',[email]);
  if(!existing.length){
    const hash=await bcrypt.hash(password,12);
    await db.query("INSERT INTO users(role_id,name,email,password_hash) VALUES (1,?,?,?)",[name,email,hash]);
    console.log(`Initial admin created for ${email}. Change the password after first login.`);
  }
}
async function start(){
  try{
    await db.query('SELECT 1');
    await seedAdmin();
    app.listen(port,()=>console.log(`SoundMind is running at http://localhost:${port}`));
  }catch(e){
    console.error('Startup failed. Check MySQL and your .env settings.',e.message);
    process.exit(1);
  }
}
if(require.main===module) start();
module.exports={app,start};
