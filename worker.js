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
alter table messages add column from_admin integer default 0`;
const STK=`update products set stock=stock-(select qty from order_items oi where oi.order_id=?1 and oi.product_id=products.id),sold=sold+(select qty from order_items oi where oi.order_id=?1 and oi.product_id=products.id) where id in (select product_id from order_items where order_id=?1)`;
const J=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{'content-type':'application/json',...h}});
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hash(p,salt=hex(crypto.getRandomValues(new Uint8Array(16)))){const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return salt+':'+hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},k,256))}
const check=async(p,s)=>(await hash(p,s.split(':')[0]))===s;
const sha=async t=>hex(await crypto.subtle.digest('SHA-256',enc.encode(t)));
const tok=r=>(/sid=([a-f0-9]+)/.exec(r.headers.get('cookie')||'')||[])[1];
const ck=(v,a)=>({'set-cookie':`sid=${v}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${a}`});
async function me(r,env){const t=tok(r);if(!t)return null;return env.DB.prepare(`select u.id,u.name,u.username,u.email,u.role,u.whatsapp from sessions s join users u on u.id=s.user_id where s.token_hash=? and s.expires>? and u.status='active'`).bind(await sha(t),Date.now()).first()}
async function sess(env,id){const t=hex(crypto.getRandomValues(new Uint8Array(32)));await env.DB.prepare('insert into sessions values(?,?,?)').bind(await sha(t),id,Date.now()+2592e6).run();return J({ok:1},200,ck(t,2592000))}
const log=(env,u,a,d)=>env.DB.prepare('insert into audit_logs(user_id,action,detail,created_at) values(?,?,?,?)').bind(u.id,a,d,Date.now()).run();
async function settle(env,id){
  const v=await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(id)}/verify`,{headers:{Authorization:'Bearer '+env.FLW_SECRET_KEY}}).then(r=>r.json()),d=v.data;if(!d)return 0;
  const o=await env.DB.prepare('select * from orders where tx_ref=?').bind(d.tx_ref).first();if(!o)return 0;
  if(await env.DB.prepare('select 1 from payments where flw_id=?').bind(String(d.id)).first())return o.status=='paid'?1:0;
  const ok=d.status=='successful'&&d.amount>=o.total&&d.currency==o.currency;
  const s=[env.DB.prepare('insert or ignore into payments(order_id,tx_ref,flw_id,amount,currency,status,created_at) values(?,?,?,?,?,?,?)').bind(o.id,d.tx_ref,String(d.id),d.amount,d.currency,d.status,Date.now())];
  if(ok&&o.status=='pending'){s.push(env.DB.prepare(`update orders set status='paid' where id=?`).bind(o.id),env.DB.prepare(`update products set stock=stock-(select qty from order_items oi where oi.order_id=?1 and oi.product_id=products.id),sold=sold+(select qty from order_items oi where oi.order_id=?1 and oi.product_id=products.id) where id in (select product_id from order_items where order_id=?1)`).bind(o.id))}
  await env.DB.batch(s);return ok?1:0}
const ITYPES=['import-export','wholesale','sourcing','procurement','supply','logistics','partnerships','branding','industrial','digital','contact'];
const T=['apps','inquiries','users','order_items','wishlists','products','categories','orders','payments','vendors','banners','settings','messages','notifications','audit_logs'];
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
 const am=p.match(/^\/api\/apps\/(\d+)$/);if(am){const r=await env.DB.prepare('select id,name,image,description from apps where id=? and active=1').bind(am[1]).first();return r?J(r):J({error:'Not found'},404)}
 if(p=='/api/config'){const r=await env.DB.prepare(`select value from settings where key='payment_mode'`).first();return J({mode:r&&r.value=='auto'?'auto':'manual'})}
 if(p=='/api/products'){const q=u.searchParams,w=[`status='published'`],a=[];
  if(q.get('q')){w.push('(name like ? or description like ?)');a.push('%'+q.get('q')+'%','%'+q.get('q')+'%')}
  if(q.get('cat')){w.push('category_id=?');a.push(q.get('cat'))}
  if(q.get('f'))w.push('featured=1');
  if(q.get('app')){w.push('app_id=?');a.push(q.get('app'))}
  const rnd=q.get('sort')=='random',o=rnd?'(id*7919+?)%10007':({new:'id desc',low:'price asc',high:'price desc',best:'sold desc',coins:'coins asc,price asc'}[q.get('sort')]||'id desc');
  return J((await env.DB.prepare(`select * from products where ${w.join(' and ')} order by ${o} limit 24 offset ?`).bind(...a,...(rnd?[(+q.get('seed')||0)|0]:[]),Math.max(0,+q.get('page')||0)*24).all()).results)}
 let m=p.match(/^\/api\/products\/(\d+)$/);
 if(m){const r=await env.DB.prepare(`select * from products where id=? and status='published'`).bind(m[1]).first();return r?J(r):J({error:'Not found'},404)}
 if(p=='/api/auth/register'){const b=await req.json(),{name,username,email,country,phone,pin,password}=b;
  if(!name||!/^[\w.]{3,30}$/.test(username||'')||!/^\S+@\S+\.\S+$/.test(email||'')||!country||!phone||!/^\d{4}$/.test(pin||'')||(password||'').length<8)return J({error:'Check your details: username 3+ chars, PIN 4 digits, password 8+ chars'},400);
  try{const adm=email.toLowerCase()==(env.ADMIN_EMAIL||'-').toLowerCase();
   const r=await env.DB.prepare('insert into users(name,username,email,country,phone,pin_hash,pass_hash,role,created_at) values(?,?,?,?,?,?,?,?,?)').bind(name,username.toLowerCase(),email.toLowerCase(),country,phone,await hash(pin),await hash(password),adm?'admin':'customer',Date.now()).run();
   return sess(env,r.meta.last_row_id)}catch(e){return J({error:'Email or username already used'},409)}}
 if(p=='/api/auth/login'){const b=await req.json(),l=(b.login||'').toLowerCase();
  const r=await env.DB.prepare(`select id,pass_hash from users where (email=?1 or username=?1) and status='active'`).bind(l).first();
  if(!r||!await check(b.password||'',r.pass_hash))return J({error:'Wrong login details'},401);return sess(env,r.id)}
 if(p=='/api/auth/logout'){const t=tok(req);if(t)await env.DB.prepare('delete from sessions where token_hash=?').bind(await sha(t)).run();return J({ok:1},200,ck('',0))}
 if(p=='/api/webhook'){if(!env.FLW_SECRET_HASH||req.headers.get('verif-hash')!=env.FLW_SECRET_HASH)return J({error:'Bad signature'},401);const b=await req.json();if(b.data&&b.data.id)await settle(env,b.data.id);return J({ok:1})}
 if(p=='/api/pay/verify'){const id=u.searchParams.get('transaction_id');const ok=id?await settle(env,id):0;return Response.redirect(u.origin+'/#/orders?paid='+ok,302)}
 if(p=='/api/inquiry'&&M=='POST'){const b=await req.json(),s=(k,n)=>String(b[k]||'').trim().slice(0,n);
  if(!ITYPES.includes(b.type)||!s('name',100)||!/^\S+@\S+\.\S+$/.test(s('email',150))||s('details',2000).length<10)return J({error:'Enter your name, a valid email and at least 10 characters of details'},400);
  const iu=await me(req,env);await env.DB.prepare('insert into inquiries(type,name,email,phone,company,country,details,user_id,created_at) values(?,?,?,?,?,?,?,?,?)').bind(b.type,s('name',100),s('email',150),s('phone',40),s('company',120),s('country',60),s('details',2000),iu?iu.id:null,Date.now()).run();return J({ok:1})}
 const user=await me(req,env);
 if(p.startsWith('/api/admin')){
  if(!user||user.role!='admin')return J({error:'Forbidden'},403);
  if(p=='/api/admin/stats')return J(await env.DB.prepare(`select (select count(*) from users) users,(select count(*) from products) products,(select count(*) from orders) orders,(select coalesce(sum(amount),0) from payments where status='successful') revenue`).first());
  if(p=='/api/admin/upload'){const f=(await req.formData()).get('file');if(!f||!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)||f.size>3e6)return J({error:'Image only, max 3MB'},400);const k=crypto.randomUUID();await env.R2.put(k,f.stream(),{httpMetadata:{contentType:f.type}});return J({url:'/img/'+k})}
  m=p.match(/^\/api\/admin\/chat(?:\/(\d+))?$/);
  if(m){if(!m[1])return J((await env.DB.prepare(`select m.user_id,u.name,u.email,m.body,m.created_at,m.from_admin from messages m join users u on u.id=m.user_id where m.id in (select max(id) from messages where subject='chat' group by user_id) order by m.id desc limit 100`).all()).results);
   if(M=='POST'){const b=await req.json(),t=String(b.body||'').trim().slice(0,1000);if(!t)return J({error:'Write a message'},400);await env.DB.prepare(`insert into messages(user_id,subject,body,created_at,from_admin) values(?,'chat',?,?,1)`).bind(m[1],t,Date.now()).run();return J({ok:1})}
   return J({user:await env.DB.prepare('select name,email from users where id=?').bind(m[1]).first(),rows:(await env.DB.prepare(`select id,body,from_admin,created_at from messages where user_id=? and subject='chat' order by id limit 200`).bind(m[1]).all()).results})}
  m=p.match(/^\/api\/admin\/(\w+)(?:\/(\d+))?$/);if(!m||!T.includes(m[1]))return J({error:'Not found'},404);
  const t=m[1],cols=(await env.DB.prepare(`pragma table_info(${t})`).all()).results.map(c=>c.name).filter(c=>!c.endsWith('_hash'));
  if(M=='GET')return J({cols,rows:(await env.DB.prepare(`select ${cols.join()} from ${t} order by id desc limit 200`).all()).results});
  if(M=='DELETE'){await env.DB.prepare(`delete from ${t} where id=?`).bind(m[2]).run();await log(env,user,'delete',t+':'+m[2]);return J({ok:1})}
  const b=await req.json(),v={};cols.forEach(c=>{if(c!='id'&&c in b)v[c]=b[c]===''?null:b[c]});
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
 if(p=='/api/chat'){if(M=='POST'){const b=await req.json(),t=String(b.body||'').trim().slice(0,1000);if(!t)return J({error:'Write a message'},400);await env.DB.prepare(`insert into messages(user_id,subject,body,created_at,from_admin) values(?,'chat',?,?,0)`).bind(user.id,t,Date.now()).run();return J({ok:1})}
  return J((await env.DB.prepare(`select id,body,from_admin,created_at from messages where user_id=? and subject='chat' order by id limit 200`).bind(user.id).all()).results)}
 m=p.match(/^\/api\/my\/(messages|notifications|payments|wishlist)$/);
 if(m){const w=m[1];
  if(w=='wishlist'&&M=='POST'){const b=await req.json(),r=await env.DB.prepare('delete from wishlists where user_id=? and product_id=?').bind(user.id,+b.id).run();if(!r.meta.changes)await env.DB.prepare('insert or ignore into wishlists(user_id,product_id) values(?,?)').bind(user.id,+b.id).run();return J({ok:1})}
  const q={messages:'select subject,body,created_at from messages where user_id=? order by id desc limit 50',notifications:'select title,body,created_at from notifications where user_id=? order by id desc limit 50',payments:'select p.tx_ref,p.amount,p.currency,p.status,p.created_at from payments p join orders o on o.id=p.order_id where o.user_id=? order by p.id desc limit 50',wishlist:`select pr.* from wishlists w join products pr on pr.id=w.product_id where w.user_id=? and pr.status='published' order by w.id desc`}[w];
  return J((await env.DB.prepare(q).bind(user.id).all()).results)}
 if(p=='/api/orders'&&M=='GET')return J((await env.DB.prepare('select id,total,currency,status,method,created_at,(select group_concat(name||\' x\'||qty,\', \') from order_items where order_id=orders.id) items from orders where user_id=? order by id desc limit 50').bind(user.id).all()).results);
 if(p=='/api/orders'&&M=='POST'){const b=await req.json(),items=Array.isArray(b.items)?b.items.slice(0,50):[],addr=String(b.address||'').trim().slice(0,500);
  if(!items.length||!addr)return J({error:'Cart and address required'},400);
  const ids=items.map(i=>+i.id),rows=(await env.DB.prepare(`select * from products where status='published' and id in (${ids.map(()=>'?').join()})`).bind(...ids).all()).results,G={};
  for(const i of items){const r=rows.find(x=>x.id==i.id),q=Math.max(1,Math.min(99,+i.qty|0));if(!r||r.stock<q)return J({error:'Unavailable: '+(r?r.name:i.id)},400);const k=r.owner_id||0;G[k]=G[k]||{t:0,L:[]};G[k].t+=r.price*q;G[k].L.push([r,q])}
  const st=Object.fromEntries((await env.DB.prepare(`select key,value from settings where key in ('payment_mode','whatsapp')`).all()).results.map(x=>[x.key,x.value])),auto=st.payment_mode=='auto',out=[];
  for(const k in G){const g=G[k],store=k=='0',wa=String(store?st.whatsapp:((await env.DB.prepare('select whatsapp from users where id=?').bind(k).first())||{}).whatsapp||'').replace(/\D/g,''),fw=store&&auto;
   if(!fw&&!wa)return J({error:store?'The store WhatsApp number is not set yet. Please contact admin.':'This seller has not set a WhatsApp number yet.'},400);
   const cur=g.L[0][0].currency||'NGN',ref='MBC-'+crypto.randomUUID(),o=await env.DB.prepare('insert into orders(user_id,total,currency,status,tx_ref,address,created_at,seller_id,method) values(?,?,?,?,?,?,?,?,?)').bind(user.id,g.t,cur,fw?'pending':'awaiting',ref,addr,Date.now(),store?null:+k,fw?'flutterwave':'whatsapp').run(),oid=o.meta.last_row_id;
   await env.DB.batch(g.L.map(([r,q])=>env.DB.prepare('insert into order_items(order_id,product_id,name,price,qty) values(?,?,?,?,?)').bind(oid,r.id,r.name,r.price,q)));
   if(fw){const f=await fetch('https://api.flutterwave.com/v3/payments',{method:'POST',headers:{Authorization:'Bearer '+env.FLW_SECRET_KEY,'content-type':'application/json'},body:JSON.stringify({tx_ref:ref,amount:g.t,currency:cur,redirect_url:u.origin+'/api/pay/verify',customer:{email:user.email,name:user.name},customizations:{title:'MBC GLOBAL'}})}).then(r=>r.json());
    if(!(f.data&&f.data.link))return J({error:'Payment could not start'},502);out.push({id:oid,method:'flutterwave',link:f.data.link})}
   else{const msg=`Hello, I want to order on MBC GLOBAL.\nOrder #${oid}\n`+g.L.map(([r,q])=>`- ${r.name} x${q}`).join('\n')+`\nTotal: ${cur} ${g.t}\nName: ${user.name}\nAddress: ${addr}`;out.push({id:oid,method:'whatsapp',seller:store?'MBC GLOBAL':g.L[0][0].vendor,link:'https://wa.me/'+wa+'?text='+encodeURIComponent(msg)})}}
  return J({orders:out})}
 const isR=user.role=='reseller',isA=user.role=='admin';
 if(p=='/api/upload'){if(!isR&&!isA)return J({error:'Forbidden'},403);const f=(await req.formData()).get('file');if(!f||!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)||f.size>5e6)return J({error:'Image only, max 5MB'},400);const k=crypto.randomUUID();await env.R2.put(k,f.stream(),{httpMetadata:{contentType:f.type}});return J({url:'/img/'+k})}
 if(p=='/api/reseller/profile'&&M=='POST'&&isR){const b=await req.json();await env.DB.prepare('update users set whatsapp=? where id=?').bind(String(b.whatsapp||'').replace(/\D/g,'').slice(0,20),user.id).run();return J({ok:1})}
 m=p.match(/^\/api\/reseller\/products(?:\/(\d+))?$/);
 if(m&&isR){
  if(M=='GET')return J((await env.DB.prepare('select * from products where owner_id=? order by id desc').bind(user.id).all()).results);
  if(M=='DELETE'){await env.DB.prepare('delete from products where id=? and owner_id=?').bind(m[1],user.id).run();return J({ok:1})}
  const b=await req.json(),name=String(b.name||'').trim().slice(0,150),price=+b.price,img=s=>String(s||'').split('\n').map(x=>x.trim()).filter(x=>x.startsWith('/img/'));
  if(!name||!(price>0))return J({error:'Name and price are required'},400);
  const v=[name,String(b.description||'').slice(0,3000),price,+b.category_id||null,Math.max(0,+b.stock|0),String(b.sku||'').slice(0,60),img(b.image)[0]||null,img(b.images).join('\n')];
  if(+b.id)await env.DB.prepare('update products set name=?,description=?,price=?,category_id=?,stock=?,sku=?,image=?,images=? where id=? and owner_id=?').bind(...v,+b.id,user.id).run();
  else await env.DB.prepare(`insert into products(name,description,price,category_id,stock,sku,image,images,owner_id,vendor,status,created_at) values(?,?,?,?,?,?,?,?,?,?,'published',?)`).bind(...v,user.id,user.name,Date.now()).run();
  return J({ok:1})}
 if(p=='/api/seller/orders'&&M=='GET'&&isR)return J((await env.DB.prepare(`select o.id,o.total,o.currency,o.status,o.address,u.name cname,u.phone cphone,(select group_concat(name||' x'||qty,', ') from order_items where order_id=o.id) items from orders o join users u on u.id=o.user_id where o.seller_id=? order by o.id desc limit 50`).bind(user.id).all()).results);
 m=p.match(/^\/api\/seller\/orders\/(\d+)\/sold$/);
 if(m&&M=='POST'&&(isR||isA)){const o=await env.DB.prepare(`select id from orders where id=? and status in ('pending','awaiting') and (seller_id=? or ?)`).bind(m[1],user.id,isA?1:0).first();if(!o)return J({error:'Order not found'},404);
  await env.DB.batch([env.DB.prepare(`update orders set status='paid' where id=?`).bind(o.id),env.DB.prepare(STK).bind(o.id)]);await log(env,user,'sold','order:'+o.id);return J({ok:1})}
 return J({error:'Not found'},404)
 }catch(e){console.error(e);if(/no such (table|column)/i.test(String(e.message))){try{await init(env,!/no such table: (users|categories|products)/i.test(String(e.message)));return J({error:'Setting up database, please refresh'},503)}catch(x){console.error(x)}}return J({error:'Server error',hint:String(e&&e.message||e).slice(0,160)},500)}}};
