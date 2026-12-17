require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, "site.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS articles (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 title TEXT NOT NULL, excerpt TEXT NOT NULL DEFAULT '',
 body TEXT NOT NULL DEFAULT '', date TEXT NOT NULL,
 published INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS enquiries (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL, phone TEXT NOT NULL, message TEXT DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "30kb" }));
app.use(express.urlencoded({ extended: false, limit: "30kb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false }));
app.use(session({
 secret: process.env.SESSION_SECRET || "change-this-session-secret-before-deploy",
 resave: false, saveUninitialized: false,
 store: new SQLiteStore({ db: "sessions.sqlite", dir: DATA_DIR }),
 cookie: { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "public")));

const adminUser = process.env.ADMIN_USERNAME;
const adminHash = process.env.ADMIN_PASSWORD_HASH;
function requireAdmin(req,res,next){ if(req.session && req.session.admin) return next(); return res.status(401).json({error:"Unauthorized"}); }
function clean(v,max=3000){ return String(v||"").trim().slice(0,max); }

async function telegramNotify(text){
 const token=process.env.TELEGRAM_BOT_TOKEN, chatId=process.env.TELEGRAM_CHAT_ID;
 if(!token || !chatId) return false;
 const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{
  method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({chat_id:chatId,text,disable_web_page_preview:true})
 });
 if(!r.ok) throw new Error("Telegram notification failed");
 return true;
}

app.post("/api/contact", rateLimit({windowMs:60*60*1000,limit:5}), async(req,res)=>{
 const name=clean(req.body.name,100), phone=clean(req.body.phone,40), message=clean(req.body.message,1500);
 if(!name || !phone) return res.status(400).json({error:"Name and phone are required"});
 if(!/^[+0-9()\-\s]{7,40}$/.test(phone)) return res.status(400).json({error:"Invalid phone number"});
 const result=db.prepare("INSERT INTO enquiries(name,phone,message) VALUES(?,?,?)").run(name,phone,message);
 let notified=false;
 try{ notified=await telegramNotify(`Yangi sayt murojaati\\nIsm: ${name}\\nTelefon: ${phone}\\nXabar: ${message||"—"}\\nID: ${result.lastInsertRowid}`); }
 catch(e){ console.error(e.message); }
 res.json({ok:true,telegramNotified:notified});
});

app.get("/api/articles",(req,res)=>{
 const rows=db.prepare("SELECT id,title,excerpt,date FROM articles WHERE published=1 ORDER BY date DESC,id DESC LIMIT 30").all();
 res.json(rows);
});

app.post("/api/admin/login", rateLimit({windowMs:15*60*1000,limit:10}), async(req,res)=>{
 const username=clean(req.body.username,80), password=String(req.body.password||"");
 if(!adminUser || !adminHash) return res.status(503).json({error:"Admin credentials are not configured"});
 if(username!==adminUser || !(await bcrypt.compare(password,adminHash))) return res.status(401).json({error:"Invalid credentials"});
 req.session.admin=true; res.json({ok:true});
});
app.post("/api/admin/logout",requireAdmin,(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get("/api/admin/enquiries",requireAdmin,(req,res)=>res.json(db.prepare("SELECT * FROM enquiries ORDER BY id DESC LIMIT 200").all()));
app.get("/api/admin/articles",requireAdmin,(req,res)=>res.json(db.prepare("SELECT * FROM articles ORDER BY id DESC").all()));
app.post("/api/admin/articles",requireAdmin,(req,res)=>{
 const title=clean(req.body.title,180), excerpt=clean(req.body.excerpt,500), body=clean(req.body.body,12000), date=clean(req.body.date,20)||new Date().toISOString().slice(0,10), published=req.body.published?1:0;
 if(!title || !body) return res.status(400).json({error:"Title and article body are required"});
 const info=db.prepare("INSERT INTO articles(title,excerpt,body,date,published) VALUES(?,?,?,?,?)").run(title,excerpt,body,date,published);
 res.json({ok:true,id:info.lastInsertRowid});
});
app.put("/api/admin/articles/:id",requireAdmin,(req,res)=>{
 const title=clean(req.body.title,180), excerpt=clean(req.body.excerpt,500), body=clean(req.body.body,12000), date=clean(req.body.date,20), published=req.body.published?1:0;
 if(!title || !body) return res.status(400).json({error:"Title and article body are required"});
 const info=db.prepare("UPDATE articles SET title=?,excerpt=?,body=?,date=?,published=? WHERE id=?").run(title,excerpt,body,date,published,Number(req.params.id));
 res.json({ok:info.changes>0});
});
app.delete("/api/admin/articles/:id",requireAdmin,(req,res)=>{
 const info=db.prepare("DELETE FROM articles WHERE id=?").run(Number(req.params.id)); res.json({ok:info.changes>0});
});
app.get("/admin",(req,res)=>res.sendFile(path.join(__dirname,"public","admin.html")));
app.get("/health",(req,res)=>res.json({ok:true}));
app.listen(PORT,()=>console.log(`Website listening on ${PORT}`));
