-- 14 masala products in the "sacche" category: unit = packet, price label = "one packet", price 0.
-- They are added HIDDEN (is_active = false) so nobody can order them at Rs 0.
-- Set the selling price (and buying price) of each in Admin -> Products, then switch it on.
-- Safe to run more than once (a product whose web address already exists is skipped).
insert into public.products (category_id, unit_id, name, name_urdu, slug, unit_label, selling_price, is_active, sort_order)
select c.id, (select id from public.units where code = 'packet'), p.name, p.name_urdu, p.slug, 'one packet', 0, false, p.sort
from (values
  ('Biryani Masala',               'بریانی مصالحہ',            'biryani-masala',               1),
  ('Fried Fish Masala',            'فرائی مچھلی مصالحہ',       'fried-fish-masala',            2),
  ('Achari Gosht Masala',          'اچاری گوشت',               'achari-gosht-masala',          3),
  ('Black Pepper Powder',          'کالی مرچ پاؤڈر',           'black-pepper-powder',          4),
  ('Bombay Biryani',               'بمبئی بریانی',              'bombay-biryani',               5),
  ('Shami Kabab Masala',           'شامی کباب',                'shami-kabab-masala',           6),
  ('Chicken White Karahi Masala',  'چکن وائٹ کڑاہی مصالحہ',    'chicken-white-karahi-masala',  7),
  ('Aromatic Garlic Powder',       'خوشبودار لہسن پاؤڈر',      'aromatic-garlic-powder',       8),
  ('Karahi Gosht Masala',          'کڑاہی گوشت',               'karahi-gosht-masala',          9),
  ('Korma Masala',                 'قورمہ مصالحہ',             'korma-masala',                10),
  ('Bombay Biryani Masala',        'بمبئی بریانی مصالحہ',      'bombay-biryani-masala',       11),
  ('Chicken Masala',               'مرغی مصالحہ',              'chicken-masala',              12),
  ('Chicken Tikka Masala',         'چکن تکہ',                  'chicken-tikka-masala',        13),
  ('Fruit Chaat Masala',           'فروٹ چاٹ مصالحہ',          'fruit-chaat-masala',          14)
) as p(name, name_urdu, slug, sort)
join public.categories c on c.slug = 'sacche'
on conflict (slug) do nothing;
