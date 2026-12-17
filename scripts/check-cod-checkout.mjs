// Run against a fresh in-memory Postgres engine. PGLITE_MODULE may point to an isolated install.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { processNotification } from '../supabase/functions/send-order-email/worker.ts';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const buyer = crypto.randomUUID();
const attempt = crypto.randomUUID();
const folder = 'supabase/migrations/';
try {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create schema private;
    create table auth.users(id uuid primary key,email text);
    create function auth.uid() returns uuid language sql as $$select current_setting('test.buyer')::uuid$$;
    create function private.current_user_role() returns text language sql as $$select current_setting('test.role')$$;
    create table profiles(id uuid,account_kind text);
    create table products(id text primary key,name text,in_stock boolean,prices jsonb);
    create table coupons(code text,active boolean,min_order_inr int,discount_percent int);
    create table inquiries(id uuid primary key,inquiry_type text);
    set test.buyer='${buyer}'; set test.role='subscriber';
    insert into auth.users values('${buyer}','buyer@example.test');
    insert into profiles values('${buyer}','personal');
    insert into coupons values('HARVEST',true,499,10);
    insert into products values('pea','Pea',true,'{"100g":125,"500g":500,"1kg":1100}');
  `);
  const schema = JSON.parse(await readFile(folder+'snapshots/20261216-public-schema.json'));
  const columns = schema.columns.filter(c=>c.table_name==='orders').map(c=>
    [c.column_name,c.udt_name,c.column_default && 'default '+c.column_default,c.is_nullable==='NO' && 'not null'].filter(Boolean).join(' '));
  await db.exec('create table orders('+columns.concat(schema.constraints.filter(c=>c.rel==='orders').map(c=>c.def)).join(',')+')');
  for (const file of (await readdir(folder)).filter(f=>f.startsWith('20261217')).sort()) {
    await db.exec(await readFile(folder+file,'utf8'));
  }
  const delivery = {name:'Test Buyer',phone:'9123456789',pin:'751021',address:'Test Street',city:'Test City',state:'Odisha',business:'Test Farm',schedule:'One-time order'};
  const item = {productId:'pea',quantity:1,packSize:'100g'};
  async function place(key,cart,total,promo='',details=delivery) {
    const result = await db.query('select * from place_cod_order($1,$2,$3,$4,$5)',
      [key,JSON.stringify(cart),JSON.stringify(details),promo,total]);
    return result.rows[0];
  }
  const [home, concurrent] = await Promise.all([place(attempt,[item],194),place(attempt,[item],194)]);
  assert.equal(home.order_number,concurrent.order_number);
  assert.equal(home.payment_method,'COD');
  assert.equal(home.status,'Received');
  const recovered = await place(attempt,[],0,'',{city:'Changed'});
  assert.deepEqual(recovered,home);
  const [count] = (await db.query('select count(*)::int as n from orders')).rows;
  assert.equal(count.n,1);
  await db.exec("update profiles set account_kind='business'");
  const bulk = await place(crypto.randomUUID(),[{...item,packSize:'1kg',quantity:3}],2673,'HARVEST');
  assert.deepEqual([bulk.account_kind,bulk.subtotal_inr,bulk.discount_inr,bulk.shipping_inr],['business',3300,627,0]);
  const cutoff = await place(crypto.randomUUID(),[{...item,packSize:'500g',quantity:2}],969,'HARVEST');
  assert.equal(cutoff.shipping_inr,69);
  await assert.rejects(place(crypto.randomUUID(),[item],1),/Prices changed/);
  await assert.rejects(place(crypto.randomUUID(),[item],194,'HARVEST'),/promo/);
  await assert.rejects(place(crypto.randomUUID(),[{...item,quantity:0}],0),/quantities/);
  await db.exec("update products set in_stock=false");
  await assert.rejects(place(crypto.randomUUID(),[item],194),/unavailable/);
  const roles = (await db.query(`select has_table_privilege('authenticated','orders','insert') as direct_insert,
    has_function_privilege('authenticated','claim_notification()','execute') as claim,
    has_function_privilege('anon','place_cod_order(uuid,jsonb,jsonb,text,integer)','execute') as guest`)).rows[0];
  assert.deepEqual(roles,{direct_insert:false,claim:false,guest:false});
  await db.exec("set test.role='fulfillment'; update orders set status='Harvesting'");
  await assert.rejects(db.exec("update orders set status='Cancelled'"),/unavailable/);
  await db.exec("set test.role='manager'; update orders set status='Cancelled'");
  assert.equal((await db.query('select cancelled_from from orders limit 1')).rows[0].cancelled_from,'Harvesting');
  await assert.rejects(db.exec("update orders set status='Received'"),/unavailable/);
  await db.exec("insert into inquiries values(gen_random_uuid(),'Contact')");
  const contacts = [];
  const claim = async () => (await db.query('select claim_notification() as job')).rows[0].job;
  const finish = id => db.query('select finish_notification($1)',[id]);
  let failed;
  for (let job; (job=await claim());) {
    if (job.audience==='staff' && !failed) {
      failed=job.id;
      await assert.rejects(processNotification(job,'staff@example.test',async()=>{throw Error('offline')},finish),/offline/);
    } else await processNotification(job,'staff@example.test',async(id,to)=>contacts.push([id,to]),finish);
  }
  await db.query("update private.notification_jobs set available_at=now() where id=$1",[failed]);
  const retry = await claim();
  assert.equal(retry.id,failed);
  await processNotification(retry,'staff@example.test',async(id,to)=>contacts.push([id,to]),finish);
  assert.equal(await claim(),null);
  assert.equal(contacts.length,7);
  assert.equal(new Set(contacts.map(([id])=>id)).size,7);
  assert.equal(contacts.filter(([,to])=>to==='buyer@example.test').length,3);
  console.log('Passed COD home/bulk receipts, coupon threshold, replay, queue recovery, permissions and status checks.');
} finally {
  await db.close();
}
