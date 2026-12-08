-- Sample data. Run once on Supabase Cloud: paste into SQL Editor, or `npm run db:seed`.

insert into public.events (id, title, slug, description, location, start_time, end_time, banner_url, category, status)
values
  ('11111111-1111-1111-1111-111111111111',
   'Sóng Festival 2027', 'song-festival-2027',
   'Lễ hội âm nhạc ngoài trời lớn nhất mùa hè với hơn 20 nghệ sĩ trong và ngoài nước.',
   'Công viên Yên Sở, Hà Nội', now() + interval '30 days', now() + interval '30 days 8 hours',
   'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=80',
   'Âm nhạc', 'published'),
  ('22222222-2222-2222-2222-222222222222',
   'AI Builders Summit', 'ai-builders-summit',
   'Hội thảo một ngày dành cho kỹ sư và founder xây dựng sản phẩm AI.',
   'GEM Center, TP. Hồ Chí Minh', now() + interval '14 days', now() + interval '14 days 9 hours',
   'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80',
   'Hội thảo', 'published'),
  ('33333333-3333-3333-3333-333333333333',
   'Saigon Night Run', 'saigon-night-run',
   'Giải chạy đêm 5km / 10km / 21km xuyên trung tâm thành phố.',
   'Phố đi bộ Nguyễn Huệ, TP. Hồ Chí Minh', now() + interval '45 days', now() + interval '45 days 5 hours',
   'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?w=1200&q=80',
   'Thể thao', 'published'),
  ('44444444-4444-4444-4444-444444444444',
   'Hài độc thoại: Đêm Thứ Sáu', 'hai-doc-thoai-dem-thu-sau',
   'Đêm stand-up comedy với các danh hài trẻ.',
   'Nhà hát Bến Thành, TP. Hồ Chí Minh', now() + interval '7 days', now() + interval '7 days 2 hours',
   'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=1200&q=80',
   'Giải trí', 'published');

insert into public.ticket_types (event_id, name, price, total_quantity, available_quantity)
values
  ('11111111-1111-1111-1111-111111111111', 'GA', 990000, 2000, 1240),
  ('11111111-1111-1111-1111-111111111111', 'VIP', 2490000, 300, 42),
  ('22222222-2222-2222-2222-222222222222', 'Standard', 450000, 500, 310),
  ('22222222-2222-2222-2222-222222222222', 'Founder Pass', 1500000, 80, 12),
  ('33333333-3333-3333-3333-333333333333', '5KM', 350000, 1500, 900),
  ('33333333-3333-3333-3333-333333333333', '21KM', 690000, 600, 0),
  ('44444444-4444-4444-4444-444444444444', 'Standard', 300000, 250, 88);
