USE soundmindset;

INSERT IGNORE INTO products(category_id,name,slug,sku,description,price_ugx,stock_quantity,image_url,is_sample,is_active)
SELECT c.id, 'Demo Electric Guitar', 'demo-electric-guitar', 'SM-DEMO-GTR',
'Demonstration product only. Replace with a verified model, specifications, price and stock.', NULL, 0,
'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=800&q=80', TRUE, TRUE
FROM categories c WHERE c.slug='guitars';

INSERT IGNORE INTO products(category_id,name,slug,sku,description,price_ugx,stock_quantity,image_url,is_sample,is_active)
SELECT c.id, 'Demo Audio Mixer', 'demo-audio-mixer', 'SM-DEMO-MIX',
'Demonstration product only. Confirm channels, features, price and availability before publishing.', NULL, 0,
'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&q=80', TRUE, TRUE
FROM categories c WHERE c.slug='mixers-amplifiers';

INSERT IGNORE INTO products(category_id,name,slug,sku,description,price_ugx,stock_quantity,image_url,is_sample,is_active)
SELECT c.id, 'Demo Stage Speaker', 'demo-stage-speaker', 'SM-DEMO-SPK',
'Demonstration product only. Replace with verified product information and pricing.', NULL, 0,
'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=800&q=80', TRUE, TRUE
FROM categories c WHERE c.slug='speakers-subwoofers';

INSERT IGNORE INTO products(category_id,name,slug,sku,description,price_ugx,stock_quantity,image_url,is_sample,is_active)
SELECT c.id, 'Demo Keyboard', 'demo-keyboard', 'SM-DEMO-KEY',
'Demonstration product only. Replace with verified model details and price.', NULL, 0,
'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?auto=format&fit=crop&w=800&q=80', TRUE, TRUE
FROM categories c WHERE c.slug='keyboards';

INSERT INTO rental_equipment(name,description,daily_rate_ugx,quantity_available,is_active)
SELECT 'Demo Powered Speaker','Demonstration rental item. Confirm model, rate and availability before use.',NULL,2,FALSE
WHERE NOT EXISTS (SELECT 1 FROM rental_equipment WHERE name='Demo Powered Speaker');

INSERT INTO rental_equipment(name,description,daily_rate_ugx,quantity_available,is_active)
SELECT 'Demo Microphone','Demonstration rental item. Confirm model, rate and availability before use.',NULL,4,FALSE
WHERE NOT EXISTS (SELECT 1 FROM rental_equipment WHERE name='Demo Microphone');
