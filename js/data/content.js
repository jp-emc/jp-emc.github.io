// ============================================================
// content.js — giáo trình mẫu Minna no Nihongo
// Bài 1–10 (N5) + bài 25 mẫu (N4). Giảng viên nạp bằng nút
// "Nạp giáo trình mẫu" hoặc thêm bài mới trong Kho bài tập.
// w = từ (kanji/kana), r = cách đọc (furigana, kana), m = nghĩa VN,
// img = emoji minh hoạ hoặc URL ảnh, ex = ví dụ
// ============================================================

export const CURRICULUM = [
  {
    number: 1, title: 'はじめまして — Lần đầu gặp gỡ',
    summary: 'Tự giới thiệu: N1は N2です。Câu hỏi だれ/なん. Chào hỏi cơ bản.',
    grammar: [
      'N1は N2です — N1 là N2 (は là trợ từ chủ đề)',
      'Câu hỏi: 〜ですか。Trả lời はい/いいえ',
      'そうです / ちがいます — Đúng vậy / Không phải',
      'Trợ từ の — sở hữu (わたしの本: sách của tôi)',
      'Gọi người khác bằng 〜さん; khi nói về chính mình KHÔNG dùng さん'
    ],
    kanji: [
      { k:'人', r:'じん・にん', m:'người', ex:'あの人 は 先生です。' },
      { k:'日', r:'じつ・にち', m:'ngày; mặt trời', ex:'日本 = Nhật Bản' },
      { k:'本', r:'ほん', m:'sách; gốc', ex:'この本 は わたしのです。' },
      { k:'名', r:'めい', m:'tên', ex:'お名前 は？' }
    ],
    vocab: [
      { w:'わたし', r:'watashi', m:'tôi', img:'🙋', ex:'わたしは 学生です。' },
      { w:'あなた', r:'anata', m:'bạn', img:'🫵' },
      { w:'あの人', r:'あのひと', m:'người kia', img:'🧍' },
      { w:'みなさん', r:'minasan', m:'các bạn, mọi người', img:'👥' },
      { w:'先生', r:'せんせい', m:'thầy/cô giáo', img:'🧑‍🏫' },
      { w:'学生', r:'がくせい', m:'học sinh, sinh viên', img:'🎒' },
      { w:'会社員', r:'かいしゃいん', m:'nhân viên công ty', img:'💼' },
      { w:'銀行員', r:'ぎんこういん', m:'nhân viên ngân hàng', img:'🏦' },
      { w:'医者', r:'いしゃ', m:'bác sĩ', img:'🩺' },
      { w:'研究者', r:'けんきゅうしゃ', m:'nhà nghiên cứu', img:'🔬' },
      { w:'エンジニア', r:'えんじにあ', m:'kỹ sư', img:'🛠️' },
      { w:'大学', r:'だいがく', m:'trường đại học', img:'🎓' },
      { w:'病院', r:'びょういん', m:'bệnh viện', img:'🏥' },
      { w:'〜さい', r:'さい', m:'…tuổi', img:'🎂' },
      { w:'名前', r:'なまえ', m:'tên', img:'🏷️' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'わたし（　）学生です。', choices:['は','を','が','に'], answer:'A',
        explanation:'は = trợ từ chủ đề: "Tôi LÀ học sinh."' },
      { kind:'renshuu', session_no:1, prompt:'あのかたは（　）ですか。— 先生です。', choices:['だれ','なん','どこ','いつ'], answer:'A',
        explanation:'だれ = ai. Với người lớn trọng sự dùng どなた.' },
      { kind:'renshuu', session_no:1, prompt:'「医者」đọc là gì?', choices:['いしゃ','いしや','きしゃ','えし'], answer:'A',
        explanation:'医者（いしゃ）= bác sĩ.' },
      { kind:'renshuu', session_no:1, prompt:'これは（　）ですか。— 辞書です。', choices:['なん','だれ','どこ','どう'], answer:'A',
        explanation:'なん = cái gì (trước ですか đọc là なん).' },
      { kind:'mondai', session_no:1, prompt:'Chọn cách nói đúng khi tự giới thiệu:', choices:['マイクです。','マイクさんです。','マイク様です。','わたしはマイクさんです。'], answer:'A',
        explanation:'Khi nói về chính mình không dùng さん.' },
      { kind:'fukushuu', session_no:2, prompt:'— サントスさんは 学生ですか。—（　），学生じゃありません。', choices:['いいえ','はい','そう','これ'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: マイクさんは どこですか。',
        audio_text:'マイクさんは 病院です。ワットさんは 大学です。',
        choices:['病院','大学','銀行','学校'], answer:'A',
        script:'マイクさんは 病院です。ワットさんは 大学です。' }
    ]
  },
  {
    number: 2, title: 'これは本です — Chỉ vật dụng',
    summary: 'これ/それ/あれ, この/その/あの, hỏi なん, sở hữu だれの.',
    grammar: [
      'これ/それ/あれ — cái này / cái đó (gửi người nghe) / cái kia',
      'この N / その N / あの N — đứng trước danh từ',
      'だれの N — N của ai; なん — cái gì',
      'も — cũng (thay は)'
    ],
    kanji: [
      { k:'円', r:'えん', m:'yên (tiền)', ex:'これは 100円です。' },
      { k:'気', r:'き', m:'khí, tinh thần', ex:'元気 です。' },
      { k:'車', r:'しゃ', m:'xe', ex:'電車 = tàu điện' },
      { k:'時', r:'じ', m:'giờ', ex:'何時 ですか。' }
    ],
    vocab: [
      { w:'これ', r:'kore', m:'cái này', img:'☝️' },
      { w:'それ', r:'sore', m:'cái đó (gần người nghe)', img:'👉' },
      { w:'あれ', r:'are', m:'cái kia', img:'👆' },
      { w:'この〜', r:'この', m:'…này' },
      { w:'本', r:'ほん', m:'sách', img:'📚', ex:'これは 本です。' },
      { w:'辞書', r:'じしょ', m:'từ điển', img:'📕' },
      { w:'新聞', r:'しんぶん', m:'báo', img:'📰' },
      { w:'雑誌', r:'ざっし', m:'tạp chí', img:'🗞️' },
      { w:'手帳', r:'てちょう', m:'sổ tay', img:'📓' },
      { w:'鉛筆', r:'えんぴつ', m:'bút chì', img:'✏️' },
      { w:'鍵', r:'かぎ', m:'chìa khóa', img:'🔑' },
      { w:'時計', r:'とけい', m:'đồng hồ', img:'⌚' },
      { w:'傘', r:'かさ', m:'cái ô', img:'☂️' },
      { w:'鞄', r:'かばん', m:'cặp, túi xách', img:'👜' },
      { w:'携帯電話', r:'けいたいでんわ', m:'điện thoại di động', img:'📱' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'これは（　）です。— Trả lời: đó là từ điển của tôi.', choices:['辞書','新聞','傘','時計'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'その時計は（　）ですか。— わたしのです。', choices:['だれの','なんの','どこ','どうして'], answer:'A',
        explanation:'だれの = của ai.' },
      { kind:'renshuu', session_no:1, prompt:'これは（　）ですか。— 100円です。', choices:['いくら','なん','だれ','いつ'], answer:'A',
        explanation:'いくら = bao nhiêu tiền.' },
      { kind:'mondai', session_no:1, prompt:'あなたの（　）は これですか。— はい、そうです。', choices:['傘','もう','まだ','たぶん'], answer:'A' },
      { kind:'fukushuu', session_no:2, prompt:'あれは わたしの（　）じゃ ありません。私のは これです。', choices:['辞書','今','昨日','そう'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: これは だれの 傘ですか。',
        audio_text:'これは サントスさんの 傘です。この 辞書は ワットさんの です。',
        choices:['サントスさん','ワットさん','マイクさん','先生'], answer:'A',
        script:'これは サントスさんの 傘です。この 辞書は ワットさんの です。' }
    ]
  },
  {
    number: 3, title: 'ここは事務所です — Địa điểm',
    summary: 'ここ/そこ/あそこ/こちら, hỏi địa điểm どこ/どちら, quốc tịch.',
    grammar: [
      'ここ/そこ/あそこ/どこ — chỗ này / chỗ đó / chỗ kia / đâu',
      'こちら/そちら/あちら/どちら — lịch sự hơn; cũng hỏi "bạn từ đâu"',
      'N1は N2（địa điểm）です — Vị trí',
      'お国はどちらですか — Bạn đến từ đâu?'
    ],
    kanji: [
      { k:'国', r:'こく', m:'nước, quốc gia', ex:'お国は どちらですか。' },
      { k:'会', r:'かい', m:'gặp, hội', ex:'会社 = công ty' },
      { k:'社', r:'しゃ', m:'công ty', ex:'会社員 = nhân viên công ty' },
      { k:'店', r:'てん', m:'cửa hàng', ex:'売店 = quầy bán lẻ' }
    ],
    vocab: [
      { w:'ここ', r:'koko', m:'chỗ này', img:'📍' },
      { w:'そこ', r:'soko', m:'chỗ đó', img:'🫵' },
      { w:'あそこ', r:'asoko', m:'chỗ kia', img:'🗼' },
      { w:'どこ', r:'doko', m:'ở đâu', img:'❓' },
      { w:'こちら', r:'kochira', m:'phía này (lịch sự)' },
      { w:'どちら', r:'dochira', m:'phía nào (lịch sự)' },
      { w:'事務所', r:'じむしょ', m:'văn phòng', img:'🏢' },
      { w:'会議室', r:'かいぎしつ', m:'phòng họp', img:'🪑' },
      { w:'食堂', r:'しょくどう', m:'căng tin', img:'🍜' },
      { w:'お手洗い', r:'おといれ', m:'nhà vệ sinh', img:'🚻' },
      { w:'喫茶店', r:'きっさてん', m:'quán cà phê', img:'☕' },
      { w:'売店', r:'ばいてん', m:'quầy bán lẻ', img:'🏪' },
      { w:'駅', r:'えき', m:'nhà ga', img:'🚉' },
      { w:'空港', r:'くうこう', m:'sân bay', img:'✈️' },
      { w:'お国', r:'おくに', m:'quốc gia (của bạn)', img:'🌏' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'トイレは（　）ですか。— あそこです。', choices:['どこ','だれ','なん','いつ'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'—（　）は 事務所です。Hãy chỉ chỗ này (lịch sự):', choices:['こちら','あちら','どちら','そちら'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'お国は（　）ですか。— ベトナムです。', choices:['どちら','どこも','だれ','なん'], answer:'A',
        explanation:'Hỏi quốc tịch lịch sự: お国はどちらですか。' },
      { kind:'mondai', session_no:1, prompt:'Chọn câu đúng:', choices:['ここは 会議室です。','ここに 会議室はです。','会議室は ここはです。','ここで 会議室です。'], answer:'A',
        explanation:'Mẫu: N1は N2です (N2 = địa điểm).' },
      { kind:'fukushuu', session_no:2, prompt:'食堂は あそこです。（　）も あそこです。(Căng tin cũng ở đó)', choices:['売店','時計','鉛筆','わたし'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: 会議室は どこですか。',
        audio_text:'事務所は あそこです。会議室は 二階です。',
        choices:['二階（tầng 2）','一階（tầng 1）','あそこ','ここ'], answer:'A',
        script:'事務所は あそこです。会議室は 二階です。' }
    ]
  },
  {
    number: 4, title: '寮は何時からですか — Giờ giấc',
    summary: 'Nói giờ: 〜時〜分, ごぜん/ごご, から〜まで. Lịch hoạt động ngày.',
    grammar: [
      'いま何時ですか — Bây giờ mấy giờ?',
      'N1から N2まで — từ … đến …',
      '〜時（じ）／〜分（ふん・ぷん）／はん（rưỡi）'
    ],
    kanji: [
      { k:'半', r:'はん', m:'nửa', ex:'9時半 = 9 giờ rưỡi' },
      { k:'分', r:'ふん', m:'phút', ex:'10分 = 10 phút' },
      { k:'今', r:'こん', m:'bây giờ', ex:'今 何時ですか。' },
      { k:'何', r:'なん', m:'cái gì', ex:'何時 = mấy giờ' }
    ],
    vocab: [
      { w:'今', r:'いま', m:'bây giờ', img:'⏰' },
      { w:'〜時', r:'じ', m:'…giờ' },
      { w:'〜分', r:'ふん', m:'…phút' },
      { w:'はん', r:'han', m:'rưỡi', img:'🕦' },
      { w:'午前', r:'ごぜん', m:'buổi sáng (AM)', img:'🌅' },
      { w:'午後', r:'ごご', m:'buổi chiều (PM)', img:'🌆' },
      { w:'昨日', r:'きのう', m:'hôm qua', img:'⬅️' },
      { w:'今日', r:'きょう', m:'hôm nay', img:'📅' },
      { w:'明日', r:'あした', m:'ngày mai', img:'➡️' },
      { w:'学校', r:'がっこう', m:'trường học', img:'🏫' },
      { w:'会議', r:'かいぎ', m:'cuộc họp', img:'🗣️' },
      { w:'映画', r:'えいが', m:'phim', img:'🎬' },
      { w:'図書館', r:'としょかん', m:'thư viện', img:'📖' },
      { w:'銀行', r:'ぎんこう', m:'ngân hàng', img:'🏦' },
      { w:'寮', r:'りょう', m:'ký túc xá', img:'🏠' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'いま（　）ですか。', choices:['何時','なん','いくら','だれ'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'9時30分 đọc là:', choices:['九時半','九時分','九半時','九三十'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'寮は 8時（　）5時まで です。', choices:['から','まで','に','で'], answer:'A',
        explanation:'から…まで = từ … đến …' },
      { kind:'mondai', session_no:1, prompt:'Chọn câu hỏi đúng về giờ:', choices:['今 何時ですか。','今 何分ですか。','今 いつですか。','今 いくらですか。'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: 映画は 何時からですか。',
        audio_text:'会議は 午前 九時から 十一時半までです。映画は 午後 三時からです。',
        choices:['午後3時','午前9時','午後3時半','午前11時'], answer:'A',
        script:'会議は 午前 九時から 十一時半までです。映画は 午後 三時からです。' }
    ]
  },
  {
    number: 5, title: '大学へ行きます — Đi đến một nơi',
    summary: 'Động từ ます: 行きます/来ます/帰ります. Trợ từ へ/で/と. Phương tiện.',
    grammar: [
      'N（nơi）へ 行きます — đi đến N',
      'N（phương tiện）で 行きます — đi bằng N',
      'N（người）と 行きます — đi cùng N',
      'いつ — khi nào'
    ],
    kanji: [
      { k:'行', r:'こう・い', m:'đi', ex:'大学へ 行きます。' },
      { k:'来', r:'らい・く', m:'đến', ex:'日本へ 来ました。' },
      { k:'帰', r:'き', m:'về (nhà)', ex:'国へ 帰ります。' },
      { k:'電', r:'でん', m:'điện', ex:'電車 = tàu điện' }
    ],
    vocab: [
      { w:'行きます', r:'いきます', m:'đi', img:'🚶' },
      { w:'来ます', r:'きます', m:'đến', img:'🛬' },
      { w:'帰ります', r:'かえります', m:'về', img:'🏠' },
      { w:'電車', r:'でんしゃ', m:'tàu điện', img:'🚃' },
      { w:'地下鉄', r:'ちかてつ', m:'tàu điện ngầm', img:'🚇' },
      { w:'バス', r:'basu', m:'xe buýt', img:'🚌' },
      { w:'タクシー', r:'takushii', m:'xe tắc xi', img:'🚕' },
      { w:'自転車', r:'じてんしゃ', m:'xe đạp', img:'🚲' },
      { w:'飛行機', r:'ひこうき', m:'máy bay', img:'✈️' },
      { w:'歩いて', r:'あるいて', m:'đi bộ', img:'👟' },
      { w:'友達', r:'ともだち', m:'bạn bè', img:'🧑‍🤝‍🧑' },
      { w:'一人で', r:'ひとりで', m:'một mình', img:'🧍' },
      { w:'いつ', r:'itsu', m:'khi nào', img:'❓' },
      { w:'新幹線', r:'しんかんせん', m:'tàu Shinkansen', img:'🚄' },
      { w:'〜月', r:'がつ', m:'tháng …', img:'🗓️' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'京都（　）行きます。', choices:['へ','を','が','の'], answer:'A',
        explanation:'へ = hướng đến (địa điểm đích).' },
      { kind:'renshuu', session_no:1, prompt:'バス（　）行きます。', choices:['で','へ','に','と'], answer:'A',
        explanation:'で = phương tiện.' },
      { kind:'renshuu', session_no:1, prompt:'友達（　）行きます。', choices:['と','で','へ','を'], answer:'A',
        explanation:'と = cùng với ai.' },
      { kind:'mondai', session_no:1, prompt:'「Đi bộ đến trường」nói là:', choices:['歩いて 学校へ 行きます','学校で 歩きます','学校へ 歩きます','学校を 歩いて行きます'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: ワットさんは どうやって 大学へ 行きますか。',
        audio_text:'ワットさんは 毎日 自転車で 大学へ 行きます。休みの 日は 地下鉄で 行きます。',
        choices:['自転車','地下鉄','バス','歩いて'], answer:'A',
        script:'ワットさんは 毎日 自転車で 大学へ 行きます。休みの 日は 地下鉄で 行きます。' }
    ]
  },
  {
    number: 6, title: 'いっしょに行きませんか — Mời rủ',
    summary: '読みます/書きます/聞きます/撮ります/します. Mời: 〜ませんか/〜ましょう.',
    grammar: [
      'Nを 読みます — đọc N (を = tân ngữ)',
      '〜ませんか — Bạn … nhé? (mời)',
      '〜ましょう — Cùng … nào!',
      'で — nơi diễn ra hành động (うちで 映画を 見ます)'
    ],
    kanji: [
      { k:'読', r:'どく', m:'đọc', ex:'本を 読みます。' },
      { k:'書', r:'しょ', m:'viết', ex:'手紙を 書きます。' },
      { k:'聞', r:'ぶん・き', m:'nghe', ex:'音楽を 聞きます。' },
      { k:'写', r:'しゃ', m:'chụp, chép', ex:'写真を 撮ります。' }
    ],
    vocab: [
      { w:'読みます', r:'よみます', m:'đọc', img:'📖' },
      { w:'書きます', r:'かきます', m:'viết', img:'✍️' },
      { w:'聞きます', r:'ききます', m:'nghe', img:'👂' },
      { w:'見ます', r:'みます', m:'xem', img:'👀' },
      { w:'撮ります', r:'とります', m:'chụp (ảnh)', img:'📷' },
      { w:'します', r:'shimasu', m:'làm', img:'⚒️' },
      { w:'写真', r:'しゃしん', m:'ảnh', img:'🖼️' },
      { w:'手紙', r:'てがみ', m:'thư', img:'✉️' },
      { w:'レポート', r:'repooto', m:'bài báo cáo', img:'📄' },
      { w:'音楽', r:'おんがく', m:'nhạc', img:'🎵' },
      { w:'切手', r:'きって', m:'tem thư', img:'邮票', ex:'切手を 買います。' },
      { w:'荷物', r:'にもつ', m:'hành lý', img:'🧳' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'新聞（　）読みます。', choices:['を','が','に','へ'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'いっしょに 映画（　）行きませんか。', choices:['へ','を','で','も'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'— テニスを しませんか。—（　）、しましょう。', choices:['いいですね','いいえ','ちがいます','そうですか'], answer:'A' },
      { kind:'mondai', session_no:1, prompt:'家で 映画を見ます。Trong câu này 「で」có nghĩa:', choices:['nơi diễn ra hành động','phương tiện','hướng đến','thời điểm'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: きょう 何を しますか。',
        audio_text:'きょうの 午後、図書館で レポートを 書きます。',
        choices:['レポートを書きます','映画を見ます','音楽を聞きます','本を読みます'], answer:'A',
        script:'きょうの 午後、図書館で レポートを 書きます。' }
    ]
  },
  {
    number: 7, title: '切符を買います — Mua sắm',
    summary: 'Động từ cắt/mua/trả tiền/gửi/nộp. 数量词: 〜つ, 〜冊, 〜本.',
    grammar: [
      'Nを 買います — mua N',
      'めから たのんで ください (mẫu ở cửa hàng)',
      'Số lượng: 〜つ／〜冊（さつ）／〜枚（まい）／〜本（ほん）'
    ],
    kanji: [
      { k:'買', r:'ばい・か', m:'mua', ex:'パンを 買います。' },
      { k:'売', r:'ばい', m:'bán', ex:'売店 = quầy bán lẻ' },
      { k:'切', r:'せつ・き', m:'cắt', ex:'切符 = vé' },
      { k:'払', r:'ふつ・はら', m:'trả tiền', ex:'お金を 払います。' }
    ],
    vocab: [
      { w:'切ります', r:'きります', m:'cắt', img:'✂️' },
      { w:'買います', r:'かいます', m:'mua', img:'🛒' },
      { w:'払います', r:'はらいます', m:'trả tiền', img:'💸' },
      { w:'出します', r:'だします', m:'gửi, nộp', img:'📮' },
      { w:'選びます', r:'えらびます', m:'chọn', img:'🤏' },
      { w:'切符', r:'きっぷ', m:'vé', img:'🎫' },
      { w:'パン', r:'pan', m:'bánh mì', img:'🍞' },
      { w:'コーヒー', r:'koohii', m:'cà phê', img:'☕' },
      { w:'水', r:'みず', m:'nước', img:'💧' },
      { w:'自動販売機', r:'じどうはんばいき', m:'máy bán hàng tự động', img:'🥤' },
      { w:'〜枚', r:'まい', m:'…cái (dẹt)' },
      { w:'〜冊', r:'さつ', m:'…quyển (sách)' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'パン（　）買います。', choices:['を','が','で','へ'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'本を 二（　）買いました。', choices:['冊','枚','本','つ'], answer:'A',
        explanation:'Sách đếm bằng 冊.' },
      { kind:'renshuu', session_no:1, prompt:'切符（　）売り場は どこですか。', choices:['の','を','で','が'], answer:'A' },
      { kind:'mondai', session_no:1, prompt:'Ở máy bán hàng tự động, để nói "trả tiền":', choices:['お金を 入れて、ボタンを 押します','お金を 買って、ボタンを 押します','お金で 入れます','ボタンを 買います'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: 何を 買いますか。',
        audio_text:'きょう 友達と デパートへ 行きます。靴と 傘を 買います。',
        choices:['靴と傘','パンと水','本と辞書','切符'], answer:'A',
        script:'きょう 友達と デパートへ 行きます。靴と 傘を 買います。' }
    ]
  },
  {
    number: 8, title: '映画は何時からですか — Bố trí thời gian',
    summary: '会います/します/送ります/あげます/もらいます. から/まで với thời gian.',
    grammar: [
      'Nに 会います — gặp N (người dùng に)',
      'Nを 送ります — gửi N',
      'N1に N2を あげます — tặng N2 cho N1',
      'N1に N2を もらいます — nhận N2 từ N1'
    ],
    kanji: [
      { k:'送', r:'そう・おく', m:'gửi', ex:'手紙を 送ります。' },
      { k:'発', r:'はつ', m:'khởi phát', ex:'出発 = khởi hành' },
      { k:'知', r:'ち', m:'biết', ex:'知りません。' },
      { k:'使', r:'し', m:'dùng', ex:'使って ください。' }
    ],
    vocab: [
      { w:'会います', r:'あいます', m:'gặp', img:'🤝' },
      { w:'送ります', r:'おくります', m:'gửi', img:'📤' },
      { w:'あげます', r:'agemasu', m:'tặng (cho người khác)', img:'🎁' },
      { w:'もらいます', r:'moraimasu', m:'nhận', img:'🫴' },
      { w:'貸します', r:'かします', m:'cho mượn', img:'🤲' },
      { w:'借ります', r:'かります', m:'mượn', img:'🙋' },
      { w:'習います', r:'ならいます', m:'học (từ thầy)', img:'👨‍🏫' },
      { w:'伝えます', r:'つたえます', m:'nhắn lại', img:'📣' },
      { w:'電話します', r:'でんわします', m:'gọi điện', img:'☎️' },
      { w:'ロビー', r:'robii', m:'sảnh, đại sảnh', img:'🛋️' },
      { w:'アポイント', r:'apointo', m:'cuộc hẹn' },
      { w:'乗り場', r:'のりば', m:'nơi đón xe', img:'🚏' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'先生（　）会います。', choices:['に','を','と','で'], answer:'A',
        explanation:'Gặp ai: Nに 会います.' },
      { kind:'renshuu', session_no:1, prompt:'家族（　）手紙を 送ります。', choices:['に','を','が','へ'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'映画は 7時（　）始まります。', choices:['から','まで','に','も'], answer:'A' },
      { kind:'mondai', session_no:1, prompt:'「Cho mượn bút」nói là:', choices:['鉛筆を 貸します','鉛筆を 借ります','鉛筆に 貸します','鉛筆を もらいます'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: 何時に 会いますか。',
        audio_text:'あしたの 午前 十時に 駅の ロビーで 先生に 会います。',
        choices:['午前10時','午後10時','午前4時','午後4時'], answer:'A',
        script:'あしたの 午前 十時に 駅の ロビーで 先生に 会います。' }
    ]
  },
  {
    number: 9, title: '日本語の勉強 — Học tiếng Nhật',
    summary: '好きです/上手です. が với tính từ cảm xúc. Hỏi sở trường.',
    grammar: [
      'Nが 好きです — thích N',
      'Nが 上手です — giỏi N; Nが 下手です — kém N',
      'どうして〜から — tại sao / vì',
      'S1し、S2し — vừa … vừa …'
    ],
    kanji: [
      { k:'勉', r:'べん', m:'học', ex:'勉強します = học' },
      { k:'強', r:'きょう', m:'mạnh', ex:'勉強 = học tập' },
      { k:'楽', r:'らく・がく', m:'vui, nhạc', ex:'音楽 = âm nhạc' },
      { k:'語', r:'ご', m:'ngôn ngữ', ex:'日本語 = tiếng Nhật' }
    ],
    vocab: [
      { w:'わかります', r:'wakarimasu', m:'hiểu', img:'💡' },
      { w:'あります', r:'arimasu', m:'có', img:'📦' },
      { w:'好きです', r:'すきです', m:'thích', img:'❤️' },
      { w:'嫌いです', r:'きらいです', m:'ghét', img:'💔' },
      { w:'上手です', r:'じょうずです', m:'giỏi', img:'🏆' },
      { w:'下手です', r:'へたです', m:'kém', img:'😅' },
      { w:'音楽', r:'おんがく', m:'âm nhạc', img:'🎵' },
      { w:'カラオケ', r:'karaoke', m:'karaoke', img:'🎤' },
      { w:'歌', r:'うた', m:'bài hát', img:'🎶' },
      { w:'アニメ', r:'anime', m:'hoạt hình', img:'🧸' },
      { w:'料理', r:'りょうり', m:'nấu ăn; món ăn', img:'🍳' },
      { w:'勉強します', r:'べんきょうします', m:'học tập', img:'📚' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'音楽（　）好きです。', choices:['が','を','は','に'], answer:'A',
        explanation:'Tính từ cảm xúc dùng が: 好きです／上手です.' },
      { kind:'renshuu', session_no:1, prompt:'カラオケ（　）行きます。', choices:['へ','を','が','の'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'日本語が（　）。— Chọn nghĩa "giỏi"', choices:['上手です','好きです','あります','わかります'], answer:'A' },
      { kind:'mondai', session_no:1, prompt:'Chọn câu đúng:', choices:['サントスさんは 料理が 上手です','サントスさんは 料理を 上手です','サントスさんは 料理に 上手です','サントスさんは 料理は 好きをです'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: ワットさんは 何が 好きですか。',
        audio_text:'ワットさんは 音楽が 好きです。でも、歌は 下手です。',
        choices:['音楽','歌','料理','アニメ'], answer:'A',
        script:'ワットさんは 音楽が 好きです。でも、歌は 下手です。' }
    ]
  },
  {
    number: 10, title: 'わたしの家族 — Gia đình',
    summary: 'います/あります (sự tồn tại). Đếm người: 〜人. Giới thiệu gia đình.',
    grammar: [
      'Nが います／あります — có (người/động vật dùng います, vật dùng あります)',
      '〜人（にん）— đếm người',
      'N1の N2 — quan hệ (妹の けん)'
    ],
    kanji: [
      { k:'家', r:'か', m:'nhà, gia đình', ex:'家族 = gia đình' },
      { k:'族', r:'ぞく', m:'tộc, nhóm', ex:'家族 = gia đình' },
      { k:'父', r:'ふ', m:'cha', ex:'父 = cha (của mình)' },
      { k:'母', r:'ぼ', m:'mẹ', ex:'母 = mẹ (của mình)' }
    ],
    vocab: [
      { w:'います', r:'imasu', m:'có (người/động vật)', img:'🧑' },
      { w:'家族', r:'かぞく', m:'gia đình', img:'👪' },
      { w:'父', r:'ちち', m:'cha (của mình)', img:'👨' },
      { w:'母', r:'はは', m:'mẹ (của mình)', img:'👩' },
      { w:'兄', r:'あに', m:'anh trai (của mình)', img:'🧑' },
      { w:'姉', r:'あね', m:'chị gái (của mình)', img:'👩' },
      { w:'弟', r:'おとうと', m:'em trai', img:'👦' },
      { w:'妹', r:'いもうと', m:'em gái', img:'👧' },
      { w:'おじいさん', r:'ojiisan', m:'ông', img:'👴' },
      { w:'おばあさん', r:'obaasan', m:'bà', img:'👵' },
      { w:'子供', r:'こども', m:'trẻ con', img:'🧒' },
      { w:'〜人', r:'にん', m:'…người (đếm)' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'家族（　）4人です。', choices:['は','が','を','に'], answer:'A' },
      { kind:'renshuu', session_no:1, prompt:'猫（ねこ）が（　）。', choices:['います','あります','します','行きます'], answer:'A',
        explanation:'Động vật dùng います.' },
      { kind:'renshuu', session_no:1, prompt:'「3 người」đọc là:', choices:['三人（さんにん）','三枚（さんまい）','三冊（さんさつ）','三本（さんぼん）'], answer:'A' },
      { kind:'mondai', session_no:1, prompt:'Chọn câu đúng:', choices:['兄弟が いますか。','兄弟を いますか。','兄弟に いますか。','兄弟で いますか。'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: ワットさんに 兄弟が いますか。',
        audio_text:'ワットさんに 妹が います。でも、兄は いません。',
        choices:['妹がいます','兄がいます','いません','兄弟が2人います'], answer:'A',
        script:'ワットさんに 妹が います。でも、兄は いません。' }
    ]
  },
  {
    number: 25, title: 'たら — Câu điều kiện (N4)',
    summary: 'Mẫu điều kiện 〔Động từ dạng た〕たら: nếu … thì …. Renshuu B bài 25.',
    grammar: [
      'Động từ dạng た ＋ ら、〜 — nếu … thì …',
      'Tính từ-i bỏ い ＋ かったら — nếu (tính từ) thì',
      'Tính từ-na / danh từ ＋ だったら — nếu là … thì',
      'Ví dụ: 雨が 降ったら、出かけません。— Nếu trời mưa thì không đi chơi.'
    ],
    kanji: [
      { k:'雨', r:'う', m:'mưa', ex:'雨が 降ったら…' },
      { k:'降', r:'こう・ふ', m:'rơi, rớt (mưa/tuyết)', ex:'雪が 降ります。' },
      { k:'忘', r:'ぼう・わす', m:'quên', ex:'忘れないで ください。' },
      { k:'急', r:'きゅう・いそ', m:'gấp, nhanh', ex:'急いで ください。' }
    ],
    vocab: [
      { w:'降ります', r:'ふります', m:'rơi, mưa/tuyết xuống', img:'🌧️' },
      { w:'忘れます', r:'わすれます', m:'quên', img:'🤦' },
      { w:'急ぎます', r:'いそぎます', m:'vội, gấp', img:'🏃' },
      { w:'待ちます', r:'まちます', m:'chờ', img:'🧘' },
      { w:'直します', r:'なおします', m:'sửa, chữa', img:'🔧' },
      { w:'運びます', r:'はこびます', m:'vận chuyển', img:'📦' },
      { w:'なくします', r:'nakushimasu', m:'làm mất', img:'🔍' },
      { w:'探します', r:'さがします', m:'tìm kiếm', img:'🔎' },
      { w:'お財布', r:'おさいふ', m:'ví tiền', img:'👛' },
      { w:'暗い', r:'くらい', m:'tối, mờ', img:'🌑' },
      { w:'暇', r:'ひま', m:'rảnh rỗi', img:'🛋️' },
      { w:'親切', r:'しんせつ', m:'tử tế', img:'💗' }
    ],
    exercises: [
      { kind:'renshuu', session_no:1, prompt:'雨が（　）出かけません。', choices:['降ったら','降るたら','降った','降りたらです'], answer:'A',
        explanation:'Động từ dạng た ＋ ら.' },
      { kind:'renshuu', session_no:1, prompt:'お金が（　）、この 本を 買います。', choices:['あったら','あるたら','ありたら','あった'], answer:'A',
        explanation:'ある → あった → あったら.' },
      { kind:'renshuu', session_no:1, prompt:'暇（　）、遊びに 来て ください。', choices:['だったら','なたら','だたら','でしたらん'], answer:'A',
        explanation:'Tính từ-na/danh từ ＋ だったら.' },
      { kind:'renshuu', session_no:1, prompt:'安（　）買います。', choices:['かったら','いなら','たら','くたら'], answer:'A',
        explanation:'Tính từ-i: 安い → 安かったら.' },
      { kind:'mondai', session_no:1, prompt:'Chọn câu đúng với mẫu たら:', choices:['時間が なかったら、行きません。','時間が ないたら、行きません。','時間が なかった 行きません。','時間で なかったら、行きません。'], answer:'A' },
      { kind:'fukushuu', session_no:2, prompt:'忘れ物を（　）、先生に 電話して ください。', choices:['したら','するたら','した','していたらん'], answer:'A' },
      { kind:'listening', session_no:2,
        prompt:'Nghe và trả lời: 雨が 降ったら、どうしますか。',
        audio_text:'雨が 降ったら、うちで 音楽を 聞きます。',
        choices:['うちで音楽を聞きます','出かけます','映画を見に行きます','歌を歌います'], answer:'A',
        script:'雨が 降ったら、うちで 音楽を 聞きます。' },
      { kind:'reading', session_no:2,
        prompt:'マイクさんは 雨が 降ったら 何を しますか。',
        passage:'マイクさんは 毎日 大学へ 行きます。天気が いい日は 歩いて 行きます。雨が 降ったら、バスで 行きます。日曜日、雨が 降ったら、うちで 日本語を 勉強します。晴れたら、友達と 写真を 撮りに 行きます。',
        choices:['うちで日本語を勉強します','バスで行きます','写真を撮ります','歩いて行きます'], answer:'A',
        explanation:'Đoạn cuối: 「日曜日、雨が 降ったら、うちで 日本語を 勉強します。」' }
    ]
  }
];

// Cho phép lookup: loadDictInto(CURRICULUM.flatMap(l => l.vocab))
export const ALL_VOCAB = CURRICULUM.flatMap(l => l.vocab);
