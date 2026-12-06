const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const db = require('../config/db');
const { requireLogin, requireAdmin } = require('../middleware/auth');
const { requiredString, validEmail, positiveInt } = require('../utils/validation');
const router = express.Router();

const slugify = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const fail = (res, e, status=400) => res.status(status).json({ error: e.message || 'Request failed.' });
const imageExtensions=new Set(['.gif','.jfif','.jpeg','.jpg','.png','.webp']);
const destroySession=session=>new Promise((resolve,reject)=>session.destroy(error=>error?reject(error):resolve()));

async function listSavedImages(directory,root=directory){
  const entries=await fs.readdir(directory,{withFileTypes:true});
  const images=[];
  for(const entry of entries){
    const file=path.join(directory,entry.name);
    if(entry.isDirectory())images.push(...await listSavedImages(file,root));
    else if(entry.isFile()&&imageExtensions.has(path.extname(entry.name).toLowerCase())){
      const relative=path.relative(root,file).split(path.sep).join('/');
      images.push({url:`/assets/images/${relative}`,label:relative});
    }
  }
  return images;
}

router.get('/health', async (req,res) => {
  try { await db.query('SELECT 1'); res.json({ status:'ok', database:'connected' }); }
  catch { res.status(503).json({ status:'error', database:'unavailable' }); }
});

router.get('/products', async (req,res) => {
  try {
    const params = [];
    let sql = `SELECT p.id,p.name,p.slug,p.sku,p.description,p.price_ugx,p.stock_quantity,p.image_url,p.is_sample,
      c.name AS category, c.slug AS category_slug, b.name AS brand
      FROM products p LEFT JOIN categories c ON c.id=p.category_id
      LEFT JOIN brands b ON b.id=p.brand_id WHERE p.is_active=1 AND p.is_sample=0`;
    if (req.query.q) { sql += ' AND (p.name LIKE ? OR p.description LIKE ?)'; params.push(`%${req.query.q}%`,`%${req.query.q}%`); }
    if (req.query.category) { sql += ' AND c.slug=?'; params.push(req.query.category); }
    sql += ' ORDER BY p.created_at DESC LIMIT 100';
    const [rows] = await db.query(sql,params);
    res.json(rows);
  } catch(e) { fail(res,e,500); }
});

router.get('/products/:id', async (req,res) => {
  try {
    const [rows] = await db.query(`SELECT p.*,c.name AS category,b.name AS brand FROM products p
      LEFT JOIN categories c ON c.id=p.category_id LEFT JOIN brands b ON b.id=p.brand_id
      WHERE p.id=? AND p.is_active=1 AND p.is_sample=0`,[req.params.id]);
    if (!rows.length) return res.status(404).json({error:'Product not found.'});
    res.json(rows[0]);
  } catch(e) { fail(res,e,500); }
});

router.get('/categories', async (req,res) => {
  try { const [rows]=await db.query('SELECT id,name,slug FROM categories ORDER BY name'); res.json(rows); }
  catch(e) { fail(res,e,500); }
});

router.post('/auth/register', async (req,res) => {
  try {
    const name=requiredString(req.body.name,'Name',120), email=requiredString(req.body.email,'Email',190).toLowerCase();
    const password=requiredString(req.body.password,'Password',100), phone=(req.body.phone||'').toString().slice(0,40);
    if (!validEmail(email)) throw new Error('Enter a valid email address.');
    if (password.length < 10) throw new Error('Password must contain at least 10 characters.');
    const hash=await bcrypt.hash(password,12);
    const [result]=await db.query('INSERT INTO users(role_id,name,email,phone,password_hash) VALUES (2,?,?,?,?)',[name,email,phone,hash]);
    req.session.user={id:result.insertId,name,email,role:'customer'};
    res.status(201).json({user:req.session.user});
  } catch(e) { fail(res,e,e.code==='ER_DUP_ENTRY'?409:400); }
});

router.post('/auth/login', async (req,res) => {
  try {
    const email=requiredString(req.body.email,'Email',190).toLowerCase(), password=requiredString(req.body.password,'Password',100);
    const [rows]=await db.query(`SELECT u.id,u.name,u.email,u.password_hash,r.name AS role FROM users u
      JOIN roles r ON r.id=u.role_id WHERE u.email=?`,[email]);
    if (!rows.length || !(await bcrypt.compare(password,rows[0].password_hash))) return res.status(401).json({error:'Email or password is incorrect.'});
    const user={id:rows[0].id,name:rows[0].name,email:rows[0].email,role:rows[0].role};
    req.session.user=user;
    res.json({user:req.session.user});
  } catch(e) { fail(res,e,e.status||400); }
});
router.post('/auth/admin-recovery', async (req,res) => {
  const configuredKey=(process.env.ADMIN_RECOVERY_KEY||'').trim();
  if(configuredKey.length<32)return res.status(503).json({error:'Admin recovery is not configured. Set a random ADMIN_RECOVERY_KEY of at least 32 characters in .env and restart the server.'});
  try {
    const recoveryKey=requiredString(req.body.recoveryKey,'Recovery key',512);
    const submittedHash=crypto.createHash('sha256').update(recoveryKey).digest();
    const configuredHash=crypto.createHash('sha256').update(configuredKey).digest();
    if(!crypto.timingSafeEqual(submittedHash,configuredHash))return res.status(401).json({error:'Recovery key is incorrect.'});

    const email=requiredString(req.body.newEmail,'New email',190).toLowerCase();
    const password=requiredString(req.body.newPassword,'New password',100);
    const confirmation=requiredString(req.body.confirmPassword,'Confirm password',100);
    if(!validEmail(email))throw new Error('Enter a valid email address.');
    if(password.length<10)throw new Error('Password must contain at least 10 characters.');
    if(password!==confirmation)throw new Error('Passwords do not match.');

    const [admins]=await db.query(`SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id
      WHERE r.name='admin' ORDER BY u.id LIMIT 1`);
    if(!admins.length)return res.status(404).json({error:'No administrator account was found.'});
    const [emailMatches]=await db.query('SELECT id FROM users WHERE email=? AND id<>?',[email,admins[0].id]);
    if(emailMatches.length)return res.status(409).json({error:'That email address is already in use.'});
    const passwordHash=await bcrypt.hash(password,12);
    const [result]=await db.query('UPDATE users SET email=?,password_hash=? WHERE id=?',[email,passwordHash,admins[0].id]);
    if(!result.affectedRows)return res.status(404).json({error:'Administrator account was not found.'});
    res.json({message:'Administrator credentials updated. Sign in with the new email and password.'});
  }catch(e){fail(res,e,e.status|| (e.code==='ER_DUP_ENTRY'?409:e.code?500:400));}
});
router.post('/auth/admin-password',requireAdmin,async(req,res)=>{
  try{
    const currentPassword=requiredString(req.body.currentPassword,'Current password',100);
    const password=requiredString(req.body.newPassword,'New password',100);
    const confirmation=requiredString(req.body.confirmPassword,'Confirm password',100);
    if(password.length<10)throw new Error('Password must contain at least 10 characters.');
    if(password!==confirmation)throw new Error('Passwords do not match.');
    const [admins]=await db.query(`SELECT u.id,u.password_hash FROM users u
      JOIN roles r ON r.id=u.role_id WHERE u.id=? AND r.name='admin'`,[req.session.user.id]);
    if(!admins.length)return res.status(404).json({error:'Administrator account was not found.'});
    if(!(await bcrypt.compare(currentPassword,admins[0].password_hash))){
      return res.status(401).json({error:'Current password is incorrect.'});
    }
    const passwordHash=await bcrypt.hash(password,12);
    const [result]=await db.query('UPDATE users SET password_hash=? WHERE id=?',[passwordHash,admins[0].id]);
    if(!result.affectedRows)return res.status(404).json({error:'Administrator account was not found.'});
    await destroySession(req.session);
    res.json({message:'Password changed. Sign in again with your new password.'});
  }catch(e){fail(res,e,e.status|| (e.code==='ER_DUP_ENTRY'?409:e.code?500:400));}
});
router.post('/auth/logout',(req,res)=>req.session.destroy(()=>res.json({message:'Signed out.'})));
router.get('/auth/me',(req,res)=>res.json({user:req.session.user||null}));

router.post('/orders', async (req,res) => {
  const conn=await db.getConnection();
  try {
    const name=requiredString(req.body.customer_name,'Name',120), email=requiredString(req.body.email,'Email',190);
    const phone=requiredString(req.body.phone,'Phone',40), address=requiredString(req.body.delivery_address,'Delivery address',1000);
    if(!validEmail(email)) throw new Error('Enter a valid email address.');
    if(!Array.isArray(req.body.items)||!req.body.items.length) throw new Error('Your cart is empty.');
    await conn.beginTransaction();
    let total=0, validated=[];
    for(const item of req.body.items) {
      const id=Number(item.product_id), qty=positiveInt(item.quantity);
      const [p]=await conn.query('SELECT id,name,price_ugx,stock_quantity,is_sample FROM products WHERE id=? AND is_active=1 FOR UPDATE',[id]);
      if(!p.length) throw new Error('A product in your cart is no longer available.');
      if(p[0].price_ugx===null || p[0].is_sample) throw new Error(`${p[0].name} is demonstration data. Please request a real quotation.`);
      if(p[0].stock_quantity<qty) throw new Error(`Not enough stock for ${p[0].name}.`);
      total += Number(p[0].price_ugx)*qty; validated.push({p:p[0],qty});
    }
    const orderNo='SM-'+Date.now()+'-'+crypto.randomBytes(2).toString('hex').toUpperCase();
    const [o]=await conn.query(`INSERT INTO orders(user_id,order_number,customer_name,email,phone,delivery_address,total_ugx,payment_method)
      VALUES (?,?,?,?,?,?,?,'cash_on_delivery')`,[req.session.user?.id||null,orderNo,name,email,phone,address,total]);
    for(const x of validated) {
      await conn.query('INSERT INTO order_items(order_id,product_id,product_name,unit_price_ugx,quantity) VALUES (?,?,?,?,?)',[o.insertId,x.p.id,x.p.name,x.p.price_ugx,x.qty]);
      await conn.query('UPDATE products SET stock_quantity=stock_quantity-? WHERE id=?',[x.qty,x.p.id]);
    }
    await conn.commit();
    res.status(201).json({message:'Order request received. The team will contact you to confirm.',order_number:orderNo,total_ugx:total});
  } catch(e) { await conn.rollback(); fail(res,e); }
  finally { conn.release(); }
});

router.post('/events', async (req,res) => {
  try {
    const b=req.body;
    const name=requiredString(b.customer_name,'Name',120), email=requiredString(b.email,'Email',190), phone=requiredString(b.phone,'Phone',40);
    const type=requiredString(b.event_type,'Event type',100), location=requiredString(b.location,'Location',220);
    if(!validEmail(email)) throw new Error('Enter a valid email address.');
    const date=b.event_date||null, audience=b.audience_size?positiveInt(b.audience_size,'Audience size'):null;
    const [r]=await db.query(`INSERT INTO event_bookings(customer_name,email,phone,event_type,event_date,location,audience_size,requirements,budget_range)
      VALUES(?,?,?,?,?,?,?,?,?)`,[name,email,phone,type,date,location,audience,(b.requirements||'').toString().slice(0,3000), (b.budget_range||'').toString().slice(0,100)]);
    res.status(201).json({message:'Booking enquiry submitted. This is not yet a confirmed booking.',id:r.insertId});
  } catch(e) { fail(res,e); }
});

router.get('/rentals/equipment', async (req,res) => {
  try { const [rows]=await db.query('SELECT id,name,description,daily_rate_ugx,quantity_available,image_url FROM rental_equipment WHERE is_active=1 ORDER BY name'); res.json(rows); }
  catch(e) { fail(res,e,500); }
});
router.post('/rentals', async (req,res) => {
  const conn=await db.getConnection();
  try {
    const b=req.body, name=requiredString(b.customer_name,'Name',120), email=requiredString(b.email,'Email',190);
    const phone=requiredString(b.phone,'Phone',40), location=requiredString(b.delivery_location,'Delivery location',220);
    if(!validEmail(email)) throw new Error('Enter a valid email address.');
    if(!b.start_date||!b.end_date||b.end_date<b.start_date) throw new Error('Choose valid rental dates.');
    if(!Array.isArray(b.items)||!b.items.length) throw new Error('Add at least one rental item.');
    await conn.beginTransaction();
    const [r]=await conn.query('INSERT INTO rental_requests(customer_name,email,phone,start_date,end_date,delivery_location,requirements) VALUES(?,?,?,?,?,?,?)',
      [name,email,phone,b.start_date,b.end_date,location,(b.requirements||'').toString().slice(0,3000)]);
    for(const item of b.items) {
      const id=Number(item.equipment_id), qty=positiveInt(item.quantity);
      const [eq]=await conn.query('SELECT id,name,daily_rate_ugx,quantity_available FROM rental_equipment WHERE id=? AND is_active=1 FOR UPDATE',[id]);
      if(!eq.length) throw new Error('A rental item was not found.');
      const [overlap]=await conn.query(`SELECT COALESCE(SUM(i.quantity),0) AS booked FROM rental_request_items i
        JOIN rental_requests rr ON rr.id=i.rental_request_id
        WHERE i.equipment_id=? AND rr.status IN ('approved','out')
        AND NOT (rr.end_date < ? OR rr.start_date > ?)`,[id,b.start_date,b.end_date]);
      if(Number(overlap[0].booked)+qty>eq[0].quantity_available) throw new Error(`Not enough availability for ${eq[0].name} on those dates.`);
      await conn.query('INSERT INTO rental_request_items(rental_request_id,equipment_id,quantity,quoted_daily_rate_ugx) VALUES(?,?,?,?)',[r.insertId,id,qty,eq[0].daily_rate_ugx]);
    }
    await conn.commit();
    res.status(201).json({message:'Rental enquiry submitted for review. Your rental is not confirmed yet.',id:r.insertId});
  } catch(e) { await conn.rollback(); fail(res,e); }
  finally { conn.release(); }
});

router.post('/enquiries', async (req,res) => {
  try {
    const b=req.body, name=requiredString(b.customer_name,'Name',120), email=requiredString(b.email,'Email',190).toLowerCase();
    const phone=requiredString(b.phone,'Phone',40), product=requiredString(b.product_or_service,'Product or service',180);
    if(!validEmail(email))throw new Error('Enter a valid email address.');
    const type=['importation','manufacturing','stage_led','general_quote'].includes(b.enquiry_type)?b.enquiry_type:'general_quote';
    const [r]=await db.query(`INSERT INTO service_enquiries(customer_name,email,phone,enquiry_type,product_or_service,specifications,quantity,budget,preferred_timeline,location)
      VALUES(?,?,?,?,?,?,?,?,?,?)`,[name,email,phone,type,product,(b.specifications||'').toString().slice(0,4000),b.quantity?positiveInt(b.quantity):null,(b.budget||'').toString().slice(0,100),(b.preferred_timeline||'').toString().slice(0,120),(b.location||'').toString().slice(0,220)]);
    res.status(201).json({message:'Quotation enquiry received.',id:r.insertId});
  } catch(e) { fail(res,e); }
});

router.post('/contact', async (req,res) => {
  try {
    const b=req.body, name=requiredString(b.customer_name,'Name',120), email=requiredString(b.email,'Email',190);
    const subject=requiredString(b.subject,'Subject',180), message=requiredString(b.message,'Message',4000);
    if(!validEmail(email)) throw new Error('Enter a valid email address.');
    if(b.website) return res.status(400).json({error:'Unable to submit message.'});
    const [r]=await db.query(`INSERT INTO contact_messages(customer_name,email,phone,subject,enquiry_category,message) VALUES(?,?,?,?,?,?)`,
      [name,email,(b.phone||'').toString().slice(0,40),subject,(b.enquiry_category||'').toString().slice(0,100),message]);
    res.status(201).json({message:'Your message has been received.',id:r.insertId});
  } catch(e) { fail(res,e); }
});

router.get('/admin/summary',requireAdmin,async(req,res)=>{
  try {
    const [[products]]=await db.query('SELECT COUNT(*) AS count FROM products');
    const [[orders]]=await db.query("SELECT COUNT(*) AS count FROM orders WHERE status IN ('pending','reviewing')");
    const [[events]]=await db.query("SELECT COUNT(*) AS count FROM event_bookings WHERE status IN ('pending','reviewing')");
    const [[rentals]]=await db.query("SELECT COUNT(*) AS count FROM rental_requests WHERE status='pending'");
    const [[messages]]=await db.query("SELECT COUNT(*) AS count FROM contact_messages WHERE status='new'");
    res.json({products:products.count,pendingOrders:orders.count,pendingEvents:events.count,pendingRentals:rentals.count,newMessages:messages.count});
  } catch(e) { fail(res,e,500); }
});
router.get('/admin/orders',requireAdmin,async(req,res)=>{
  try {const [rows]=await db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200');res.json(rows);}
  catch(e){fail(res,e,500);}
});
const updateStatus=(table,label,allowed)=>async(req,res)=>{
  if(!allowed.includes(req.body.status)) return res.status(400).json({error:`Invalid ${label.toLowerCase()} status.`});
  try {
    const [result]=await db.query(`UPDATE ${table} SET status=? WHERE id=?`,[req.body.status,req.params.id]);
    if(!result.affectedRows){
      const [rows]=await db.query(`SELECT id FROM ${table} WHERE id=?`,[req.params.id]);
      if(!rows.length)return res.status(404).json({error:`${label} not found.`});
    }
    res.json({message:`${label} status updated.`});
  }catch(e){fail(res,e,500);}
};
router.get('/admin/events',requireAdmin,async(req,res)=>{
  try {const [rows]=await db.query('SELECT * FROM event_bookings ORDER BY created_at DESC LIMIT 200');res.json(rows);}
  catch(e){fail(res,e,500);}
});
router.patch('/admin/events/:id/status',requireAdmin,updateStatus('event_bookings','Event request',['pending','reviewing','accepted','declined','completed']));
router.get('/admin/rentals',requireAdmin,async(req,res)=>{
  try {const [rows]=await db.query('SELECT * FROM rental_requests ORDER BY created_at DESC LIMIT 200');res.json(rows);}
  catch(e){fail(res,e,500);}
});
router.patch('/admin/rentals/:id/status',requireAdmin,updateStatus('rental_requests','Rental request',['pending','approved','declined','out','returned','cancelled']));
router.get('/admin/messages',requireAdmin,async(req,res)=>{
  try {const [rows]=await db.query('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200');res.json(rows);}
  catch(e){fail(res,e,500);}
});
router.patch('/admin/messages/:id/status',requireAdmin,updateStatus('contact_messages','Message',['new','read','replied','closed']));
router.get('/admin/product-images',requireAdmin,async(req,res)=>{
  try{
    const root=path.resolve(__dirname,'../../../frontend/assets/images');
    const images=await listSavedImages(root);
    images.sort((a,b)=>a.label.localeCompare(b.label));
    res.json(images);
  }catch(e){fail(res,e,500);}
});
router.post('/admin/products',requireAdmin,async(req,res)=>{
  try {
    const b=req.body, name=requiredString(b.name,'Product name',180), slug=slugify(name)+'-'+crypto.randomBytes(2).toString('hex');
    const price=(b.price_ugx===''||b.price_ugx==null)?null:Number(b.price_ugx);
    if(price!==null&&(!Number.isFinite(price)||price<0))throw new Error('Price must be zero or more.');
    const [r]=await db.query(`INSERT INTO products(category_id,name,slug,sku,description,price_ugx,stock_quantity,image_url,is_sample,is_active)
      VALUES(?,?,?,?,?,?,?,?,?,1)`,[b.category_id||null,name,slug,(b.sku||null),(b.description||'').toString().slice(0,3000),price,Number(b.stock_quantity||0),(b.image_url||'').toString().slice(0,500),b.is_sample===false?0:1]);
    res.status(201).json({id:r.insertId,message:'Product added.'});
  } catch(e){fail(res,e,e.code==='ER_DUP_ENTRY'?409:400);}
});
router.get('/admin/products',requireAdmin,async(req,res)=>{
  try {const [rows]=await db.query('SELECT * FROM products ORDER BY created_at DESC');res.json(rows);}
  catch(e){fail(res,e,500);}
});
router.delete('/admin/products/:id',requireAdmin,async(req,res)=>{
  try {
    const [result]=await db.query('DELETE FROM products WHERE id=?',[req.params.id]);
    if(!result.affectedRows)return res.status(404).json({error:'Product not found.'});
    res.json({message:'Product deleted.'});
  }catch(e){fail(res,e,500);}
});
router.patch('/admin/products/:id',requireAdmin,async(req,res)=>{
  try {
    const b=req.body;
    const fields=['name','description','price_ugx','stock_quantity','image_url','is_active','is_sample'];
    const updates=[], vals=[];
    for(const f of fields) if(Object.prototype.hasOwnProperty.call(b,f)){updates.push(`${f}=?`);vals.push(b[f]);}
    if(!updates.length)return res.status(400).json({error:'No fields to update.'});
    vals.push(req.params.id);
    const [r]=await db.query(`UPDATE products SET ${updates.join(',')} WHERE id=?`,vals);
    if(!r.affectedRows)return res.status(404).json({error:'Product not found.'});
    res.json({message:'Product updated.'});
  }catch(e){fail(res,e);}
});
router.get('/admin/enquiries',requireAdmin,async(req,res)=>{
  try {const [rows]=await db.query('SELECT * FROM service_enquiries ORDER BY created_at DESC LIMIT 200');res.json(rows);}
  catch(e){fail(res,e,500);}
});
router.patch('/admin/enquiries/:id/status',requireAdmin,updateStatus('service_enquiries','Quote enquiry',['pending','reviewing','quoted','closed']));
module.exports=router;
