import html from './index.html';
const SCHEMA=`
create table if not exists users(id integer primary key,name text not null,username text unique not null,email text unique not null,country text,phone text,pin_hash text,pass_hash text,role text default 'customer',status text default 'active',created_at integer);
create table if not exists sessions(token_hash text primary key,user_id integer references users(id) on delete cascade,expires integer);
create table if not exists categories(id integer primary key,name text not null,slug text);
create table if not exists products(id integer primary key,name text not null,description text,price real not null,currency text default 'NGN',category_id integer references categories(id),sku text,stock integer default 0,image text,vendor text,status text default 'published',featured integer default 0,sold integer default 0,created_at integer);
create index if not exists ix_p on products(status,category_id,id);
create table if not exists orders(id integer primary key,user_id integer references users(id),total real,currency text,status text default 'pending',tx_ref text unique,address text,created_at integer);
create index if not exists ix_o on orders(user_id);
create table if not exists order_items(id integer primary key,order_id integer references orders(id) on delete cascade,product_id integer,name text,price real,qty integer);
create table if not exists payments(id integer primary key,order_id integer,tx_ref text,flw_id text unique,amount real,currency text,status text,created_at integer);
create table if not exists vendors(id integer primary key,name text,email text,status text default 'pending');
create table if not exists banners(id integer primary key,title text,image text,link text,active integer default 1);
create table if not exists settings(id integer primary key,key text unique,value text);
create table if not exists messages(id integer primary key,user_id integer,subject text,body text,created_at integer);
create table if not exists notifications(id integer primary key,user_id integer,title text,body text,created_at integer);
create table if not exists audit_logs(id integer primary key,user_id integer,action text,detail text,created_at integer);
insert or ignore into categories(id,name,slug) values(1,'Electronics','electronics'),(2,'Fashion','fashion'),(3,'Household Goods','household'),(4,'Apps & Digital Products','apps'),(5,'Live-streaming Apps','live'),(6,'Digital Marketing Services','marketing'),(7,'Beauty & Personal Care','beauty');
insert or ignore into products(id,name,description,price,stock,category_id,featured,sold,sku,created_at) values(1,'Wireless Headphones (Bluetooth)','Over-ear Bluetooth headphones.',45000,50,1,1,25,'HP-001',0),(2,'Smart Watch Series 9','Fitness and notifications.',70000,30,1,1,18,'SW-009',0),(3,'Samsung Galaxy S24','Flagship smartphone.',350000,10,1,1,32,'SG-024',0),(4,'Nike Air Max','Comfortable sneakers.',95000,40,2,1,12,'NK-001',0)`;
const MIG=`create table if not exists inquiries(id integer primary key,type text not null,name text,email text,phone text,company text,country text,details text,status text default 'new',user_id integer,created_at integer);
create index if not exists ix_inq on inquiries(status,id);
create table if not exists wishlists(id integer primary key,user_id integer references users(id) on delete cascade,product_id integer references products(id) on delete cascade,unique(user_id,product_id));
update categories set name='Electronics & Technology' where id=1 and name='Electronics';
update categories set name='Fashion & Clothing' where id=2 and name='Fashion';
update categories set name='Home & Household Goods' where id=3 and name='Household Goods';
update categories set name='Live-streaming Applications' where id=5 and name='Live-streaming Apps';
update categories set name='Digital Marketing Products & Services' where id=6 and name='Digital Marketing Services';
insert or ignore into categories(id,name,slug) values(8,'Food & Consumer Goods','food'),(9,'Agricultural Products','agriculture'),(10,'Industrial Materials','industrial'),(11,'Raw Materials & Commodities','raw'),(12,'Machinery & Equipment','machinery'),(13,'Building & Construction Materials','building'),(14,'Office & Business Supplies','office');
alter table products add column images text;
alter table products add column owner_id integer;
alter table orders add column seller_id integer;
alter table orders add column method text;
alter table users add column whatsapp text;
alter table categories add column sort integer default 100;
update categories set sort=10 where id=5 and sort=100;
update categories set sort=20 where id=8 and sort=100;
update categories set sort=30 where id=2 and sort=100;
update categories set sort=40 where id=7 and sort=100;
update categories set sort=50 where id=3 and sort=100;
update categories set sort=60 where id=1 and sort=100;
insert or ignore into categories(id,name,slug,sort) values(15,'Coins','coins',15);
insert or ignore into settings(key,value) values('payment_mode','manual'),('whatsapp','');
create table if not exists apps(id integer primary key,name text not null,image text,description text,active integer default 1,sort integer default 100);
alter table products add column app_id integer;
alter table products add column coins integer;
alter table messages add column from_admin integer default 0;
alter table users add column balance real default 0;
alter table users add column reseller_until integer default 0;
alter table products add column ptype text;
alter table apps add column referral_url text;
alter table notifications add column seen integer default 0;
alter table orders add column kind text default 'order';
alter table orders add column usd real;
alter table orders add column amount real;
alter table orders add column pay_method text;
alter table orders add column pay_name text;
alter table orders add column pay_proof text;
alter table orders add column pay_status text;
alter table orders add column reject_reason text;
alter table orders add column note text;
alter table orders add column details text;
create table if not exists wallet_tx(id integer primary key,user_id integer,type text,amount real,note text,ref text,created_at integer);
create table if not exists countries(id integer primary key,name text unique,code text,currency text,symbol text,rate real default 1,dial text,flag text,active integer default 1);
create table if not exists bank_accounts(id integer primary key,country text,account_name text,account_number text,bank_name text,active integer default 1);
create table if not exists conversations(id text primary key,user_id integer,status text default 'active',created_at integer,expires_at integer,last_at integer);
create index if not exists ix_cv on conversations(user_id,created_at);
create table if not exists chat_msgs(id integer primary key,conv_id text,sender text,body text,created_at integer);
create index if not exists ix_cm on chat_msgs(conv_id,id);
insert or ignore into countries(name,code,currency,symbol,rate,dial,flag) values('Nigeria','NG','NGN','₦',1500,'+234','🇳🇬'),('Ghana','GH','GHS','₵',15,'+233','🇬🇭'),('Kenya','KE','KES','KSh',130,'+254','🇰🇪'),('South Africa','ZA','ZAR','R',18,'+27','🇿🇦'),('United States','US','USD','$',1,'+1','🇺🇸'),('United Kingdom','GB','GBP','£',0.8,'+44','🇬🇧'),('Niger','NE','XOF','CFA',600,'+227','🇳🇪'),('Cameroon','CM','XAF','FCFA',600,'+237','🇨🇲'),('India','IN','INR','₹',84,'+91','🇮🇳'),('UAE','AE','AED','AED',3.67,'+971','🇦🇪');
insert or ignore into settings(key,value) values('reseller_fee_usd','10');
alter table countries add column fw integer default 1;
alter table users add column gender text;
alter table users add column dob text;
alter table users add column address text;
update countries set fw=0 where code in ('IN','AE');
insert or ignore into countries(name,code,currency,symbol,rate,dial,flag) values('Uganda','UG','UGX','USh',3700,'+256','🇺🇬'),('Tanzania','TZ','TZS','TSh',2650,'+255','🇹🇿'),('Rwanda','RW','RWF','FRw',1400,'+250','🇷🇼'),('Zambia','ZM','ZMW','ZK',27,'+260','🇿🇲'),('Malawi','MW','MWK','MK',1750,'+265','🇲🇼'),('Egypt','EG','EGP','E£',50,'+20','🇪🇬'),('Ethiopia','ET','ETB','Br',130,'+251','🇪🇹'),('Mozambique','MZ','MZN','MT',64,'+258','🇲🇿'),('Senegal','SN','XOF','CFA',600,'+221','🇸🇳'),('Côte d''Ivoire','CI','XOF','CFA',600,'+225','🇨🇮'),('Burkina Faso','BF','XOF','CFA',600,'+226','🇧🇫'),('Mali','ML','XOF','CFA',600,'+223','🇲🇱'),('Benin','BJ','XOF','CFA',600,'+229','🇧🇯'),('Togo','TG','XOF','CFA',600,'+228','🇹🇬'),('Gabon','GA','XAF','FCFA',600,'+241','🇬🇦'),('Congo','CG','XAF','FCFA',600,'+242','🇨🇬'),('Canada','CA','CAD','$',1.37,'+1','🇨🇦'),('Germany','DE','EUR','€',0.92,'+49','🇩🇪'),('France','FR','EUR','€',0.92,'+33','🇫🇷'),('Italy','IT','EUR','€',0.92,'+39','🇮🇹'),('Spain','ES','EUR','€',0.92,'+34','🇪🇸'),('Netherlands','NL','EUR','€',0.92,'+31','🇳🇱'),('Ireland','IE','EUR','€',0.92,'+353','🇮🇪')`;
const STK=`update products set stock=stock-(select qty from order_items oi where oi.order_id=?1 and oi.product_id=products.id),sold=sold+(select qty from order_items oi where oi.order_id=?1 and oi.product_id=products.id) where id in (select product_id from order_items where order_id=?1)`;
const J=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json',...h}});
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hash(p,salt=hex(crypto.getRandomValues(new Uint8Array(16)))){const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return salt+':'+hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},k,256))}
const check=async(p,s)=>(await hash(p,s.split(':')[0]))===s;
const sha=async t=>hex(await crypto.subtle.digest('SHA-256',enc.encode(t)));
const tok=r=>(/sid=([a-f0-9]+)/.exec(r.headers.get('cookie')||'')||[])[1];
const ck=(v,a)=>({'set-cookie':`sid=${v}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${a}`});
async function me(r,env){const t=tok(r);if(!t)return null;return env.DB.prepare(`select u.id,u.name,u.username,u.email,u.role,u.country,u.phone,u.gender,u.dob,u.address,coalesce(u.balance,0) balance,coalesce(u.reseller_until,0) reseller_until,(select count(*) from notifications where user_id=u.id and coalesce(seen,0)=0) unread from sessions s join users u on u.id=s.user_id where s.token_hash=? and s.expires>? and u.status='active'`).bind(await sha(t),Date.now()).first()}
async function sess(env,id){const t=hex(crypto.getRandomValues(new Uint8Array(32)));await env.DB.prepare('insert into sessions values(?,?,?)').bind(await sha(t),id,Date.now()+2592e6).run();return J({ok:1},200,ck(t,2592000))}
const log=(env,u,a,d)=>env.DB.prepare('insert into audit_logs(user_id,action,detail,created_at) values(?,?,?,?)').bind(u.id,a,d,Date.now()).run();
const ITYPES=['import-export','wholesale','sourcing','procurement','supply','logistics','partnerships','branding','industrial','digital','contact'];
const T=['countries','bank_accounts','wallet_tx','apps','inquiries','users','order_items','wishlists','products','categories','orders','payments','vendors','banners','settings','messages','notifications','audit_logs'];
const RSTK=STK.replace('stock=stock-','stock=stock+').replace('sold=sold+','sold=sold-');
const OID=o=>'ORD-'+new Date(o.created_at).toISOString().slice(0,10).replace(/-/g,'')+'-'+String(o.id).padStart(3,'0');
const notify=(env,uid,t,b)=>env.DB.prepare('insert into notifications(user_id,title,body,created_at) values(?,?,?,?)').bind(uid,t,b,Date.now()).run();
const notifyAdmins=(env,t,b)=>env.DB.prepare(`insert into notifications(user_id,title,body,created_at) select id,?,?,? from users where role='admin'`).bind(t,b,Date.now()).run();
const cfg=async(env,k)=>{const r=await env.DB.prepare('select value from settings where key=?').bind(k).first();return r?r.value:''};
const credit=(env,uid,usd,type,note,ref)=>env.DB.batch([env.DB.prepare('update users set balance=coalesce(balance,0)+? where id=?').bind(usd,uid),env.DB.prepare('insert into wallet_tx(user_id,type,amount,note,ref,created_at) values(?,?,?,?,?,?)').bind(uid,type,usd,note,ref||'',Date.now())]);
const CID=()=>'CHAT-'+[...crypto.getRandomValues(new Uint8Array(4))].map(x=>x.toString(36).toUpperCase().padStart(2,'0')).join('');
async function closeExp(env){const r=(await env.DB.prepare(`select id,user_id from conversations where status='active' and expires_at<?`).bind(Date.now()).all()).results;for(const c of r){await env.DB.prepare(`update conversations set status='closed' where id=?`).bind(c.id).run();await notify(env,c.user_id,'Conversation expired','Chat '+c.id+' expired after 24 hours. You can start a new chat anytime.');await notifyAdmins(env,'Conversation closed','Chat '+c.id+' closed automatically after 24 hours.')}}
async function approve(env,o){const k=o.kind||'order',r=await env.DB.prepare(`update orders set status=?,pay_status='verified' where id=? and status='pending'`).bind(k=='order'?'processing':'completed',o.id).run();if(!r.meta.changes)return false;
 if(k=='deposit'){await credit(env,o.user_id,o.usd,'deposit','Deposit '+OID(o),o.tx_ref);await notify(env,o.user_id,'Deposit confirmed','Your wallet has been credited.')}
 else if(k=='subscription'){const u=await env.DB.prepare('select reseller_until from users where id=?').bind(o.user_id).first();await env.DB.prepare('update users set reseller_until=? where id=?').bind(Math.max(Date.now(),(u&&u.reseller_until)||0)+30*864e5,o.user_id).run();await notify(env,o.user_id,'Subscription active','Your reseller subscription is active for 30 days.')}
 else{await env.DB.prepare(STK).bind(o.id).run();await notify(env,o.user_id,'Payment confirmed',OID(o)+': payment confirmed. Your order is being processed.')}
 return true}
async function settle(env,id){const key=env.FLW_SECRET_KEY||await cfg(env,'flw_secret_key');if(!key)return 0;
 const v=await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(id)}/verify`,{headers:{Authorization:'Bearer '+key}}).then(r=>r.json()),d=v.data;if(!d||!d.tx_ref||d.status=='pending')return 0;
 const o=await env.DB.prepare('select * from orders where tx_ref=?').bind(d.tx_ref).first();if(!o)return 0;
 if(await env.DB.prepare(`select 1 from payments where flw_id=? and status='successful'`).bind(String(d.id)).first())return o.pay_status=='verified'?1:0;
 const ok=d.status=='successful'&&+d.amount>=+o.amount&&d.currency==o.currency;
 await env.DB.prepare('insert or ignore into payments(order_id,tx_ref,flw_id,amount,currency,status,created_at) values(?,?,?,?,?,?,?)').bind(o.id,d.tx_ref,String(d.id),d.amount,d.currency,ok?'successful':'failed',Date.now()).run();
 if(!ok)return 0;
 await env.DB.prepare(`update orders set pay_method='flutterwave' where id=? and status='pending'`).bind(o.id).run();
 if(await approve(env,o)){const it=(await env.DB.prepare(`select group_concat(name||' x'||qty,', ') s from order_items where order_id=?`).bind(o.id).first()).s,cu=await env.DB.prepare('select name,email from users where id=?').bind(o.user_id).first();await notifyAdmins(env,'Flutterwave payment confirmed',`${OID(o)} · ${cu.name} (${cu.email}) · ${it||o.kind} · ${d.currency} ${d.amount} · ref ${d.tx_ref}`)}
 return 1}
async function init(env,mo){if(!mo)await env.DB.batch(SCHEMA.split(';\n').map(s=>env.DB.prepare(s)));for(const s of MIG.split(';\n')){try{await env.DB.prepare(s).run()}catch(e){}}}
export default{async fetch(req,env){
 const u=new URL(req.url),p=u.pathname,M=req.method;
 try{
 if(!p.startsWith('/api')&&!p.startsWith('/img/'))return new Response(html,{headers:{'content-type':'text/html;charset=utf-8','x-frame-options':'DENY','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}});
 if(p.startsWith('/img/')){const o=await env.R2.get(p.slice(5));return o?new Response(o.body,{headers:{'content-type':o.httpMetadata.contentType,'cache-control':'public,max-age=31536000','x-content-type-options':'nosniff'}}):new Response('',{status:404})}
 if(M!='GET'&&p!='/api/webhook'&&req.headers.get('x-req')!='1')return J({error:'Bad request'},403);
 if(p=='/api/migrate'){if(!env.SETUP_KEY||req.headers.get('x-setup')!=env.SETUP_KEY)return J({error:'Forbidden'},403);for(const s of MIG.split(';\n')){try{await env.DB.prepare(s).run()}catch(e){}}return J({ok:1})}
 if(p=='/api/setup'){if(!env.SETUP_KEY||req.headers.get('x-setup')!=env.SETUP_KEY)return J({error:'Forbidden'},403);await env.DB.batch(SCHEMA.split(';\n').map(s=>env.DB.prepare(s)));return J({ok:1})}
 if(p=='/api/me')return J({user:await me(req,env)});
 if(p=='/api/categories')return J((await env.DB.prepare('select * from categories order by sort,id').all()).results);
 if(p=='/api/banners')return J((await env.DB.prepare('select id,title,image,link from banners where active=1 order by id desc limit 8').all()).results);
 if(p=='/api/apps')return J((await env.DB.prepare('select id,name,image,description from apps where active=1 order by sort,id').all()).results);
 const am=p.match(/^\/api\/apps\/(\d+)$/);if(am){const r=await env.DB.prepare('select id,name,image,description,referral_url from apps where id=? and active=1').bind(am[1]).first();return r?J(r):J({error:'Not found'},404)}
 if(p=='/api/countries')return J((await env.DB.prepare('select name,code,currency,symbol,rate,dial,flag from countries where active=1 and coalesce(fw,1)=1 order by name').all()).results);
 const pm=p.match(/^\/api\/page\/(\w+)$/);if(pm){const r=await env.DB.prepare('select value from settings where key=?').bind('page_'+pm[1]).first();return J({value:r?r.value:''})}
 if(p=='/api/config'){const r=await env.DB.prepare(`select value from settings where key='payment_mode'`).first();return J({mode:r&&r.value=='auto'?'auto':'manual'})}
 if(p=='/api/products'){const q=u.searchParams,w=[`status='published'`,'(owner_id is null or owner_id in (select id from users where reseller_until>?))'],a=[Date.now()];
  if(q.get('q')){w.push('(name like ? or description like ?)');a.push('%'+q.get('q')+'%','%'+q.get('q')+'%')}
  if(q.get('cat')){w.push('category_id=?');a.push(q.get('cat'))}
  if(q.get('f'))w.push('featured=1');
  if(q.get('app')){w.push('app_id=?');a.push(q.get('app'))}
  const rnd=q.get('sort')=='random',o=rnd?'(id*7919+?)%10007':({new:'id desc',low:'price asc',high:'price desc',best:'sold desc',coins:'coins asc,price asc'}[q.get('sort')]||'id desc');
  return J((await env.DB.prepare(`select * from products where ${w.join(' and ')} order by ${o} limit 24 offset ?`).bind(...a,...(rnd?[(+q.get('seed')||0)|0]:[]),Math.max(0,+q.get('page')||0)*24).all()).results)}
 let m=p.match(/^\/api\/products\/(\d+)$/);
 if(m){const r=await env.DB.prepare(`select * from products where id=? and status='published' and (owner_id is null or owner_id in (select id from users where reseller_until>?))`).bind(m[1],Date.now()).first();return r?J(r):J({error:'Not found'},404)}
 if(p=='/api/auth/register'){const b=await req.json(),{name,username,email,country,phone,pin,password}=b;
  if(!name||!/^[\w.]{3,30}$/.test(username||'')||!/^\S+@\S+\.\S+$/.test(email||'')||!country||!phone||!/^\d{4}$/.test(pin||'')||(password||'').length<8)return J({error:'Check your details: username 3+ chars, PIN 4 digits, password 8+ chars'},400);
  try{const adm=email.toLowerCase()==(env.ADMIN_EMAIL||'-').toLowerCase();
   const r=await env.DB.prepare('insert into users(name,username,email,country,phone,pin_hash,pass_hash,role,created_at) values(?,?,?,?,?,?,?,?,?)').bind(name,username.toLowerCase(),email.toLowerCase(),country,phone,await hash(pin),await hash(password),adm?'admin':'customer',Date.now()).run();
   return sess(env,r.meta.last_row_id)}catch(e){return J({error:'Email or username already used'},409)}}
 if(p=='/api/auth/login'){const b=await req.json(),l=(b.login||'').toLowerCase();
  const r=await env.DB.prepare(`select id,pass_hash from users where (email=?1 or username=?1) and status='active'`).bind(l).first();
  if(!r||!await check(b.password||'',r.pass_hash))return J({error:'Wrong login details'},401);return sess(env,r.id)}
 if(p=='/api/auth/logout'){const t=tok(req);if(t)await env.DB.prepare('delete from sessions where token_hash=?').bind(await sha(t)).run();return J({ok:1},200,ck('',0))}
 if(p=='/api/webhook'){const hs=env.FLW_SECRET_HASH||await cfg(env,'flw_secret_hash');if(!hs||req.headers.get('verif-hash')!=hs)return J({error:'Bad signature'},401);const b=await req.json();if(b.data&&b.data.id)await settle(env,b.data.id);return J({ok:1})}
 if(p=='/api/pay/verify'){const id=u.searchParams.get('transaction_id');const ok=id?await settle(env,id):0;return Response.redirect(u.origin+'/#/orders?paid='+ok,302)}
 if(p=='/api/inquiry'&&M=='POST'){const b=await req.json(),s=(k,n)=>String(b[k]||'').trim().slice(0,n);
  if(!ITYPES.includes(b.type)||!s('name',100)||!/^\S+@\S+\.\S+$/.test(s('email',150))||s('details',2000).length<10)return J({error:'Enter your name, a valid email and at least 10 characters of details'},400);
  const iu=await me(req,env);await env.DB.prepare('insert into inquiries(type,name,email,phone,company,country,details,user_id,created_at) values(?,?,?,?,?,?,?,?,?)').bind(b.type,s('name',100),s('email',150),s('phone',40),s('company',120),s('country',60),s('details',2000),iu?iu.id:null,Date.now()).run();return J({ok:1})}
 const user=await me(req,env);
 if(p.startsWith('/api/admin')){
  if(!user||user.role!='admin')return J({error:'Forbidden'},403);
  if(p=='/api/admin/stats')return J(await env.DB.prepare(`select (select count(*) from users) users,(select count(*) from products) products,(select count(*) from orders) orders,(select coalesce(sum(usd),0) from orders where kind='order' and status in ('processing','completed')) revenue,(select count(*) from orders where status='pending' and pay_status='submitted') verify,(select count(*) from conversations where status='active') chats`).first());
  if(p=='/api/admin/upload'){const f=(await req.formData()).get('file');if(!f||!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)||f.size>3e6)return J({error:'Image only, max 3MB'},400);const k=crypto.randomUUID();await env.R2.put(k,f.stream(),{httpMetadata:{contentType:f.type}});return J({url:'/img/'+k})}
  m=p.match(/^\/api\/admin\/chat(?:\/(CHAT-[A-Z0-9]{8}))?(?:\/(close))?$/);
  if(m){await closeExp(env);
   if(!m[1])return J((await env.DB.prepare(`select c.id,c.status,c.created_at,c.expires_at,u.name,(select sender from chat_msgs x where x.conv_id=c.id order by x.id desc limit 1) lastsender,(select body from chat_msgs x where x.conv_id=c.id order by x.id desc limit 1) last from conversations c join users u on u.id=c.user_id order by c.last_at desc limit 100`).all()).results);
   const c=await env.DB.prepare('select c.*,u.name,u.email from conversations c join users u on u.id=c.user_id where c.id=?').bind(m[1]).first();if(!c)return J({error:'Not found'},404);
   if(m[2]&&M=='POST'){await env.DB.prepare(`update conversations set status='closed' where id=?`).bind(c.id).run();await notify(env,c.user_id,'Conversation closed','Chat '+c.id+' was closed by support. You can start a new chat anytime.');return J({ok:1})}
   if(M=='POST'){if(c.status!='active')return J({error:'This conversation is closed'},403);const t=String((await req.json()).body||'').trim().slice(0,1000);if(!t)return J({error:'Write a message'},400);await env.DB.batch([env.DB.prepare(`insert into chat_msgs(conv_id,sender,body,created_at) values(?,'human',?,?)`).bind(c.id,t,Date.now()),env.DB.prepare('update conversations set last_at=? where id=?').bind(Date.now(),c.id)]);await notify(env,c.user_id,'New support reply','MBC Human replied in chat '+c.id);return J({ok:1})}
   return J({conv:c,msgs:(await env.DB.prepare('select sender,body,created_at from chat_msgs where conv_id=? order by id').bind(c.id).all()).results})}
  if(p=='/api/admin/orderlist')return J((await env.DB.prepare(`select o.id,o.kind,o.usd,o.amount,o.currency,o.status,o.pay_method,o.pay_status,o.created_at,u.name from orders o join users u on u.id=o.user_id order by o.id desc limit 200`).all()).results);
  m=p.match(/^\/api\/admin\/order\/(\d+)$/);
  if(m){const o=await env.DB.prepare('select o.*,u.name cname,u.email,u.phone,u.country from orders o join users u on u.id=o.user_id where o.id=?').bind(m[1]).first();if(!o)return J({error:'Not found'},404);
   if(M=='GET')return J({order:o,items:(await env.DB.prepare('select name,price,qty from order_items where order_id=?').bind(o.id).all()).results,pays:(await env.DB.prepare('select flw_id,amount,currency,status from payments where order_id=?').bind(o.id).all()).results});
   const b=await req.json(),act=b.action,reason=String(b.reason||'').trim().slice(0,300);
   if(act=='note'){await env.DB.prepare('update orders set note=? where id=?').bind(String(b.note||'').slice(0,500),o.id).run();return J({ok:1})}
   if(act=='verify'){if(o.status!='pending')return J({error:'Only pending orders can be verified'},400);if(!await approve(env,o))return J({error:'Already processed'},400);await env.DB.prepare(`update orders set pay_method=coalesce(pay_method,'manual') where id=?`).bind(o.id).run();await log(env,user,'verify','order:'+o.id);return J({ok:1})}
   if(act=='complete'){if(o.status!='processing')return J({error:'Only processing orders can be completed'},400);await env.DB.prepare(`update orders set status='completed' where id=?`).bind(o.id).run();await notify(env,o.user_id,'Order completed',OID(o)+' has been delivered. Thank you for choosing MBC GLOBAL.');await log(env,user,'complete','order:'+o.id);return J({ok:1})}
   if(act=='reject'){if(!reason)return J({error:'Enter the reason'},400);if(o.status!='pending'&&o.status!='processing')return J({error:'This order cannot be rejected'},400);
    const paid=o.pay_status=='verified',st=[env.DB.prepare(`update orders set status='rejected',pay_status=?,reject_reason=? where id=?`).bind(paid?'refunded':'rejected',reason,o.id)];
    if(paid&&o.kind=='order')st.push(env.DB.prepare(RSTK).bind(o.id));await env.DB.batch(st);if(paid)await credit(env,o.user_id,o.usd,'refund','Refund for '+OID(o),o.tx_ref);
    await notify(env,o.user_id,paid?'Order rejected – refunded':'Order rejected',OID(o)+': '+reason+(paid?' The amount was added to your wallet.':''));await log(env,user,'reject','order:'+o.id);return J({ok:1})}
   return J({error:'Unknown action'},400)}
  m=p.match(/^\/api\/admin\/renew\/(\d+)$/);
  if(m&&M=='POST'){const b=await req.json(),days=Math.max(1,Math.min(365,+b.days||30)),r=await env.DB.prepare('select reseller_until from users where id=?').bind(m[1]).first();if(!r)return J({error:'Not found'},404);await env.DB.prepare('update users set reseller_until=? where id=?').bind(Math.max(Date.now(),r.reseller_until||0)+days*864e5,m[1]).run();await notify(env,+m[1],'Reseller subscription renewed','Your reseller subscription was renewed for '+days+' days.');await log(env,user,'renew','user:'+m[1]);return J({ok:1})}
  m=p.match(/^\/api\/admin\/(\w+)(?:\/(\d+))?$/);if(!m||!T.includes(m[1]))return J({error:'Not found'},404);
  const t=m[1],cols=(await env.DB.prepare(`pragma table_info(${t})`).all()).results.map(c=>c.name).filter(c=>!c.endsWith('_hash'));
  if(M=='GET'){const rows=(await env.DB.prepare(`select ${cols.join()} from ${t} order by id desc limit 200`).all()).results;if(t=='settings')rows.forEach(r=>{if(/^flw_/.test(r.key)&&r.value)r.value='••••'+String(r.value).slice(-4)});return J({cols,rows})}
  if(M=='DELETE'){await env.DB.prepare(`delete from ${t} where id=?`).bind(m[2]).run();await log(env,user,'delete',t+':'+m[2]);return J({ok:1})}
  const b=await req.json(),v={};cols.forEach(c=>{if(c!='id'&&c in b)v[c]=b[c]===''?null:b[c]});
  if(t=='settings'&&String(v.value||'').startsWith('••••'))delete v.value;
  if(t=='users'&&b.password)v.pass_hash=await hash(b.password);
  if(M=='POST'&&cols.includes('created_at')&&!v.created_at)v.created_at=Date.now();
  if(M=='POST')for(const x in v)if(v[x]===null)delete v[x];
  const k=Object.keys(v);if(!k.length)return J({error:'Nothing to save'},400);
  try{if(M=='POST')await env.DB.prepare(`insert into ${t}(${k.join()}) values(${k.map(()=>'?').join()})`).bind(...k.map(x=>v[x])).run();
  else await env.DB.prepare(`update ${t} set ${k.map(x=>x+'=?').join()} where id=?`).bind(...k.map(x=>v[x]),m[2]).run()}catch(e){return J({error:'Could not save: '+e.message},400)}
  await log(env,user,M,t+':'+(m[2]||'new'));return J({ok:1})}
 if(!user)return J({error:'Login required'},401);
 if(p=='/api/auth/password'&&M=='POST'){const b=await req.json(),r=await env.DB.prepare('select pass_hash from users where id=?').bind(user.id).first();
  if(!await check(b.old||'',r.pass_hash))return J({error:'Old password is wrong'},400);
  if((b.new||'').length<8)return J({error:'New password must be 8+ characters'},400);
  await env.DB.prepare('update users set pass_hash=? where id=?').bind(await hash(b.new),user.id).run();
  await env.DB.prepare('delete from sessions where user_id=? and token_hash!=?').bind(user.id,await sha(tok(req))).run();return J({ok:1})}
 const cm=p.match(/^\/api\/chat(?:\/(CHAT-[A-Z0-9]{8}))?$/);
 if(cm){await closeExp(env);const cid=cm[1];
  if(!cid){if(M=='POST'){const a=await env.DB.prepare(`select id from conversations where user_id=? and status='active'`).bind(user.id).first();if(a)return J({id:a.id});const id=CID(),n=Date.now();await env.DB.batch([env.DB.prepare(`insert into conversations(id,user_id,status,created_at,expires_at,last_at) values(?,?,'active',?,?,?)`).bind(id,user.id,n,n+864e5,n),env.DB.prepare(`insert into chat_msgs(conv_id,sender,body,created_at) values(?,'ai',?,?)`).bind(id,'Hello! 👋 Welcome to MBC GLOBAL Support. How can we help you today? If your message is about an order, please include your Order ID.',n)]);await notifyAdmins(env,'New support chat',`${user.name} started chat ${id}`);return J({id})}
   return J((await env.DB.prepare(`select c.id,c.status,c.created_at,(select body from chat_msgs m where m.conv_id=c.id order by m.id desc limit 1) last from conversations c where c.user_id=? order by c.created_at desc limit 30`).bind(user.id).all()).results)}
  const c=await env.DB.prepare('select * from conversations where id=? and user_id=?').bind(cid,user.id).first();if(!c)return J({error:'Not found'},404);
  if(M=='POST'){if(c.status!='active'||c.expires_at<Date.now())return J({error:'This conversation has expired. Please start a new chat.'},403);const t=String((await req.json()).body||'').trim().slice(0,1000);if(!t)return J({error:'Write a message'},400);const n=Date.now(),cnt=await env.DB.prepare(`select count(*) n from chat_msgs where conv_id=? and sender='user'`).bind(cid).first(),st=[env.DB.prepare(`insert into chat_msgs(conv_id,sender,body,created_at) values(?,'user',?,?)`).bind(cid,t,n),env.DB.prepare('update conversations set last_at=? where id=?').bind(n,cid)];
   if(!cnt.n)st.push(env.DB.prepare(`insert into chat_msgs(conv_id,sender,body,created_at) values(?,'ai',?,?)`).bind(cid,'Thanks! Your message has been received. A support agent (MBC Human) will reply here shortly.',n+1));
   await env.DB.batch(st);await notifyAdmins(env,'New chat message',`${user.name} (${cid}): ${t.slice(0,80)}`);return J({ok:1})}
  return J({conv:c,msgs:(await env.DB.prepare('select sender,body,created_at from chat_msgs where conv_id=? order by id').bind(cid).all()).results})}
 m=p.match(/^\/api\/my\/(messages|notifications|payments|wishlist)$/);
 if(m){const w=m[1];
  if(w=='wishlist'&&M=='POST'){const b=await req.json(),r=await env.DB.prepare('delete from wishlists where user_id=? and product_id=?').bind(user.id,+b.id).run();if(!r.meta.changes)await env.DB.prepare('insert or ignore into wishlists(user_id,product_id) values(?,?)').bind(user.id,+b.id).run();return J({ok:1})}
  const q={messages:'select subject,body,created_at from messages where user_id=? order by id desc limit 50',notifications:'select title,body,created_at from notifications where user_id=? order by id desc limit 50',payments:'select id,kind,amount,currency,pay_method,pay_status,status,created_at from orders where user_id=? and pay_status is not null order by id desc limit 50',wishlist:`select pr.* from wishlists w join products pr on pr.id=w.product_id where w.user_id=? and pr.status='published' order by w.id desc`}[w];
  const rs=(await env.DB.prepare(q).bind(user.id).all()).results;if(w=='notifications')await env.DB.prepare('update notifications set seen=1 where user_id=?').bind(user.id).run();return J(rs)}
 const isR=user.role=='reseller',isA=user.role=='admin',rate=async c=>(await env.DB.prepare('select currency,rate from countries where currency=? and active=1 limit 1').bind(String(c||'USD')).first())||{currency:'USD',rate:1};
 const om=p.match(/^\/api\/orders(?:\/(\d+))?(?:\/(online|manual|proof))?$/);
 if(om&&!om[1]&&M=='GET')return J((await env.DB.prepare(`select id,kind,usd,amount,currency,status,pay_method,pay_status,reject_reason,created_at,(select group_concat(name||' x'||qty,', ') from order_items where order_id=orders.id) items,(select p.image from order_items oi join products p on p.id=oi.product_id where oi.order_id=orders.id limit 1) image from orders where user_id=? order by id desc limit 50`).bind(user.id).all()).results);
 if(om&&!om[1]&&M=='POST'){const b=await req.json(),items=Array.isArray(b.items)?b.items.slice(0,50):[],d=b.details||{};
  if(!items.length)return J({error:'Cart is empty'},400);
  const ids=items.map(i=>+i.id),rows=(await env.DB.prepare(`select * from products where status='published' and id in (${ids.map(()=>'?').join()}) and (owner_id is null or owner_id in (select id from users where reseller_until>?))`).bind(...ids,Date.now()).all()).results,T=new Set(),own=new Set(),L=[];let usd=0;
  for(const i of items){const r=rows.find(x=>x.id==i.id),q=Math.max(1,Math.min(99,+i.qty|0));if(!r||r.stock<q)return J({error:'Unavailable: '+(r?r.name:i.id)},400);usd+=r.price*q;T.add(r.app_id||r.ptype=='coin'?'coin':(r.ptype||'physical'));own.add(r.owner_id||0);L.push([r,q])}
  const S=k=>String(d[k]||'').trim().slice(0,300);
  if(T.has('coin')&&!S('app_user_id'))return J({error:'Enter the App User ID / Account ID'},400);
  if(T.has('physical')&&!['d_name','d_phone','d_country','d_state','d_city','d_address'].every(k=>S(k)))return J({error:'Please fill all delivery details'},400);
  if(T.has('service')&&!S('s_details'))return J({error:'Enter the service details'},400);
  const rt=await rate(b.currency),det=JSON.stringify(Object.fromEntries(Object.keys(d).filter(k=>/^(app_user_id|d_\w+|s_details)$/.test(k)).map(k=>[k,S(k)])));
  const o=await env.DB.prepare(`insert into orders(user_id,kind,total,usd,amount,currency,status,tx_ref,details,created_at,seller_id) values(?,'order',?,?,?,?,'pending',?,?,?,?)`).bind(user.id,usd,usd,Math.round(usd*rt.rate*100)/100,rt.currency,'MBC-'+crypto.randomUUID(),det,Date.now(),own.size==1&&!own.has(0)?[...own][0]:null).run(),oid=o.meta.last_row_id;
  await env.DB.batch(L.map(([r,q])=>env.DB.prepare('insert into order_items(order_id,product_id,name,price,qty) values(?,?,?,?,?)').bind(oid,r.id,r.name,r.price,q)));
  return J({id:oid})}
 if(p=='/api/deposit'&&M=='POST'){const b=await req.json(),rt=await rate(b.currency),a=Math.round((+b.amount||0)*100)/100;if(!(a>0))return J({error:'Enter an amount'},400);const usd=Math.round(a/rt.rate*100)/100;
  const o=await env.DB.prepare(`insert into orders(user_id,kind,total,usd,amount,currency,status,tx_ref,created_at) values(?,'deposit',?,?,?,?,'pending',?,?)`).bind(user.id,usd,usd,a,rt.currency,'MBC-'+crypto.randomUUID(),Date.now()).run();return J({id:o.meta.last_row_id})}
 if(om&&om[1]){const o=await env.DB.prepare('select * from orders where id=? and user_id=?').bind(om[1],user.id).first();if(!o)return J({error:'Order not found'},404);
  if(!om[2]&&M=='GET'){const items=(await env.DB.prepare('select name,price,qty from order_items where order_id=?').bind(o.id).all()).results;delete o.tx_ref;return J({...o,items})}
  if(o.status!='pending')return J({error:'This order is not waiting for payment'},400);
  if(om[2]=='online'&&M=='POST'){if(o.pay_status=='submitted')return J({error:'A manual payment was already submitted'},400);const key=env.FLW_SECRET_KEY||await cfg(env,'flw_secret_key');if(!key)return J({error:'Online payment is not available yet'},400);
   const f=await fetch('https://api.flutterwave.com/v3/payments',{method:'POST',headers:{Authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({tx_ref:o.tx_ref,amount:o.amount,currency:o.currency,redirect_url:u.origin+'/api/pay/verify',customer:{email:user.email,name:user.name},customizations:{title:'MBC GLOBAL'},meta:{order:OID(o)}})}).then(r=>r.json());
   return f.data&&f.data.link?J({link:f.data.link}):J({error:'Payment could not start'},502)}
  if(om[2]=='manual'&&M=='GET'){const a=await env.DB.prepare('select account_name,account_number,bank_name from bank_accounts where country=? and active=1 order by id desc limit 1').bind(user.country||'').first();return J(a?{account:a,amount:o.amount,currency:o.currency}:{unavailable:true})}
  if(om[2]=='proof'&&M=='POST'){if(o.pay_status=='submitted')return J({error:'Already submitted'},400);const fd=await req.formData(),f=fd.get('file'),n=String(fd.get('name')||'').trim().slice(0,100);if(!n||!f||!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)||f.size>5e6)return J({error:'Enter your full name and a receipt image (max 5MB)'},400);
   const k=crypto.randomUUID();await env.R2.put(k,f.stream(),{httpMetadata:{contentType:f.type}});await env.DB.prepare(`update orders set pay_method='manual',pay_name=?,pay_proof=?,pay_status='submitted' where id=?`).bind(n,'/img/'+k,o.id).run();await notifyAdmins(env,'Manual payment submitted',`${OID(o)} · ${user.name} · ${o.currency} ${o.amount}. Please verify.`);return J({ok:1})}}
 if(p=='/api/wallet')return J({balance:user.balance,tx:(await env.DB.prepare('select type,amount,note,created_at from wallet_tx where user_id=? order by id desc limit 50').bind(user.id).all()).results});
 if(p=='/api/profile'&&M=='POST'){const b=await req.json(),S=(k,n)=>String(b[k]||'').trim().slice(0,n),n=S('name',100),un=S('username',30).toLowerCase(),em=S('email',150).toLowerCase();
  if(!n||!/^[\w.]{3,30}$/.test(un)||!/^\S+@\S+\.\S+$/.test(em))return J({error:'Check your name, username (3+ letters or numbers) and email'},400);
  const g=['Male','Female','Other'].includes(b.gender)?b.gender:'',dob=/^\d{4}-\d{2}-\d{2}$/.test(b.dob||'')?b.dob:'',ct=await env.DB.prepare('select name from countries where name=?').bind(S('country',60)).first();
  try{await env.DB.prepare('update users set name=?,username=?,email=?,phone=?,gender=?,dob=?,country=?,address=? where id=?').bind(n,un,em,S('phone',30),g,dob,ct?ct.name:user.country,S('address',300),user.id).run()}catch(e){return J({error:'That username or email is already used'},409)}return J({ok:1})}
 if(p=='/api/upload'){if(!isR&&!isA)return J({error:'Forbidden'},403);const f=(await req.formData()).get('file');if(!f||!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)||f.size>5e6)return J({error:'Image only, max 5MB'},400);const k=crypto.randomUUID();await env.R2.put(k,f.stream(),{httpMetadata:{contentType:f.type}});return J({url:'/img/'+k})}
 if(p=='/api/reseller/info'&&isR)return J({fee:+(await cfg(env,'reseller_fee_usd'))||10,until:user.reseller_until,balance:user.balance});
 if(p=='/api/reseller/subscribe'&&M=='POST'&&isR){const b=await req.json(),fee=+(await cfg(env,'reseller_fee_usd'))||10,rt=await rate(b.currency);
  if(b.method=='wallet'){const r=await env.DB.prepare('update users set balance=balance-? where id=? and balance>=?').bind(fee,user.id,fee).run();if(!r.meta.changes)return J({error:'Your wallet balance is not enough'},400);await env.DB.batch([env.DB.prepare('update users set reseller_until=? where id=?').bind(Math.max(Date.now(),user.reseller_until||0)+30*864e5,user.id),env.DB.prepare(`insert into wallet_tx(user_id,type,amount,note,created_at) values(?,'subscription',?,'Reseller subscription (30 days)',?)`).bind(user.id,-fee,Date.now())]);return J({ok:1})}
  const o=await env.DB.prepare(`insert into orders(user_id,kind,total,usd,amount,currency,status,tx_ref,created_at) values(?,'subscription',?,?,?,?,'pending',?,?)`).bind(user.id,fee,fee,Math.round(fee*rt.rate*100)/100,rt.currency,'MBC-'+crypto.randomUUID(),Date.now()).run();return J({id:o.meta.last_row_id})}
 m=p.match(/^\/api\/reseller\/products(?:\/(\d+))?$/);
 if(m&&isR){
  if(M=='GET')return J((await env.DB.prepare('select * from products where owner_id=? order by id desc').bind(user.id).all()).results);
  if(M=='DELETE'){await env.DB.prepare('delete from products where id=? and owner_id=?').bind(m[1],user.id).run();return J({ok:1})}
  const b=await req.json(),name=String(b.name||'').trim().slice(0,150),price=+b.price,img=s=>String(s||'').split('\n').map(x=>x.trim()).filter(x=>x.startsWith('/img/'));
  if(!name||!(price>0))return J({error:'Name and price are required'},400);
  const aid=+b.app_id||null,v=[name,String(b.description||'').slice(0,3000),price,+b.category_id||null,Math.max(0,+b.stock|0),String(b.sku||'').slice(0,60),img(b.image)[0]||null,img(b.images).join('\n'),aid,aid?(+b.coins|0)||null:null,aid?'coin':(b.ptype=='service'?'service':'physical')];
  if(+b.id)await env.DB.prepare('update products set name=?,description=?,price=?,category_id=?,stock=?,sku=?,image=?,images=?,app_id=?,coins=?,ptype=? where id=? and owner_id=?').bind(...v,+b.id,user.id).run();
  else await env.DB.prepare(`insert into products(name,description,price,category_id,stock,sku,image,images,app_id,coins,ptype,owner_id,vendor,status,created_at) values(?,?,?,?,?,?,?,?,?,?,?,?,?,'published',?)`).bind(...v,user.id,user.name,Date.now()).run();
  return J({ok:1})}
 if(p=='/api/seller/orders'&&M=='GET'&&isR)return J((await env.DB.prepare(`select distinct o.id,o.usd,o.status,o.created_at,u.name cname,(select group_concat(x.name||' x'||x.qty,', ') from order_items x where x.order_id=o.id) items from orders o join order_items oi on oi.order_id=o.id join products p on p.id=oi.product_id join users u on u.id=o.user_id where p.owner_id=? and o.kind='order' order by o.id desc limit 50`).bind(user.id).all()).results);
 return J({error:'Not found'},404)
 }catch(e){console.error(e);if(/no such (table|column)/i.test(String(e.message))){try{await init(env,!/no such table: (users|categories|products)/i.test(String(e.message)));return J({error:'Setting up database, please refresh'},503)}catch(x){console.error(x)}}return J({error:'Server error',hint:String(e&&e.message||e).slice(0,160)},500)}}};
