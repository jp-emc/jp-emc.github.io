-- ============================================================
-- seed.sql — chạy SAU schema.sql (SQL Editor)
-- ============================================================
-- Lớp N4 + N5 (theo requirement: chia 2 lớp)
insert into public.classes (name, textbook) values
  ('N5', 'Minna no Nihongo I'),
  ('N4', 'Minna no Nihongo II')
on conflict (name) do nothing;

-- Lưu ý:
-- 1) Người đăng ký ĐẦU TIÊN tự động thành admin + active
--    (xem trigger handle_new_user trong schema.sql).
-- 2) Sau khi đăng nhập bằng tài khoản admin:
--    → vào "Kho bài tập" → bấm "Nạp giáo trình mẫu"
--    để tạo bài 1–10 (N5) + bài 25 (N4) kèm BTVN mẫu.
-- 3) Admin vào tab "Duyệt & quản lý" để duyệt học viên + gán lớp N4/N5.
