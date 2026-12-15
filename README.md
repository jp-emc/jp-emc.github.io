# VNJP LMS — jp-emc.github.io 🏯

Website học tiếng Nhật (N4/N5, giáo trình **Minna no Nihongo**) cho câu lạc bộ Việt–Nhật.

- **Frontend:** static SPA (vanilla JS, không cần build) → deploy GitHub Pages
- **Backend:** Supabase free tier (Auth + PostgreSQL + Row Level Security), ~30 người học
- **Ngôn ngữ UI:** tiếng Việt

## Vai trò

| Role | Quyền |
|---|---|
| `student` | Đăng ký (chờ duyệt) → học khi được duyệt & gán lớp. Làm BTVN, flashcards, ghép kanji, nghe/đọc hiểu, tra từ Ctrl+kéo, sổ từ vựng, lịch học, bảng xếp hạng, join phòng luyện tập trên lớp |
| `teacher` | Quản lý 2 lớp N4/N5: lịch dạy, điểm danh + ghi chú, materials (Drive), theo dõi từng học sinh (BTVN / % đúng / giờ học ngày-tuần-tháng + streak), bảng xếp hạng, tổ chức buổi luyện tập Kahoot-style, kho bài tập theo bài Minna, assign BTVN |
| `admin` | Thêm: **duyệt người tham dự** + gán lớp + phân quyền. Người dùng đầu tiên đăng ký tự động thành admin |

## Cài đặt (5 phút)

1. **Tạo Supabase project** tại [supabase.com](https://supabase.com) (gói Free).
2. **SQL Editor** → dán và chạy toàn bộ [`sql/schema.sql`](sql/schema.sql), sau đó chạy [`sql/seed.sql`](sql/seed.sql).
3. *(Khuyên dùng)* **Authentication → Providers → Email**: tắt **Confirm email** để thành viên vào được ngay, không cần xác nhận mail.
4. Copy **Project URL** + **anon public key** (Settings → API) dán vào [`js/config.js`](js/config.js).
5. Push repo này lên GitHub — site chạy tại `https://jp-emc.github.io`.

## Sau khi deploy

1. **Người đầu tiên đăng ký** → tự thành `admin`.
2. Đăng nhập bằng admin → **Kho bài tập** → bấm **⚡ Nạp giáo trình mẫu** → tạo bài 1–10 (N5) và bài 25 (N4) kèm flashcards, Renshuu/Kanji/Mondai/Fukushuu, nghe + đọc hiểu và **BTVN mẫu** cho từng bài.
3. Vào **🛡️ Duyệt & quản lý** → duyệt học viên đăng ký + gán lớp N4/N5.
4. Vào **Trang giảng viên** → thêm buổi học vào **Lịch dạy trong tuần**, thêm **Materials** (link Drive), bấm vào buổi học để xem kiến thức buổi cũ / tiến độ BTVN / gửi nhắc.
5. **Tổ chức buổi học**: tạo phòng luyện tập → học viên mở link `#/s/live/MÃ` → giáo viên điều khiển: mở câu → thu bài (thấy ai đã trả lời) → **👁 Hiện đáp án** (thấy ai đúng/sai) → câu tiếp.

## Tính năng tự học của học viên

- **Tra từ mọi nơi:** giữ `Ctrl` + kéo chọn từ (kể cả trong đề bài/đáp án/script) → popup nghĩa → bấm "＋ Lưu từ" để đưa vào **Sổ từ vựng**.
- **Flashcards:** từ – furigana – kanji – nghĩa – ví dụ – hình minh hoạ – phát âm (TTS tiếng Nhật). 3 chế độ: lật thẻ · nhìn nghĩa gõ chữ · ghép thẻ.
- **Renshuu/Mondai/Fukushuu:** dạng trắc nghiệm ABCD, đáp án gần giống nhau.
- **Kanji:** học trên lớp → chơi ghép thẻ `furigana ⇄ kanji`.
- **Nghe hiểu:** phát âm → chọn đáp án → hiện **script** có highlight đáp án và tra từ.
- **Đọc hiểu:** đoạn văn tra từ được, chọn đáp án, có giải thích.
- **Làm sai ngữ pháp** → tự vào **"Ngữ pháp cần nhớ"** (bấm để ôn lại bài đó).
- **Giờ học tự động:** đếm phút khi đang học (tab focus) → thống kê ngày/tuần/tháng, so với hôm qua, **streak** và **bảng xếp hạng**.

## Cấu trúc

```
index.html          — entry
css/styles.css      — toàn bộ style
js/config.js        — ⚙️ điền Supabase URL/key vào đây
js/app.js           — router, shell, heartbeat giờ học
js/db.js            — Supabase client
js/ui.js            — helpers (toast, modal, TTS, format…)
js/dict.js          — tra từ Ctrl+kéo + romaji
js/data/content.js  — dữ liệu giáo trình mẫu (bài 1–10, 25)
js/views/           — auth, student, teacher, classroom, admin
sql/schema.sql      — schema + RLS (chạy trong Supabase)
sql/seed.sql        — tạo lớp N4/N5
```
