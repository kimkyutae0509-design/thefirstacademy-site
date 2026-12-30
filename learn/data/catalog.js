/* =========================================================
   THE FIRST 통합 학습관 — Talk in 커리큘럼 카탈로그
   100% 자체 제작 Talk in 시리즈 콘텐츠 (외부 교재·시험지 무단 복제 0%)
   · VOCA 1~6권(3,600단어)은 ../voca/data/volN.js 를 직접 불러옵니다.
   ========================================================= */
window.LEARN_CATALOG = (function () {
  'use strict';

  var VOCA_VOLS = {
    1: '초등', 2: '중1~중2', 3: '중3~고1', 4: '고2', 5: '고3', 6: '수능 심화'
  };

  var SERIES = {
    voca: { id: 'voca', code: 'Talk in VOCA', short: 'VOCA', label: '어휘', desc: '15 DAY × 40단어 · 전 6권 3,600단어 · 품사 영영풀이' },
    grammar: { id: 'grammar', code: 'Talk in Grammar', short: 'Grammar', label: '문법', desc: 'BOOK 1~3 · HIGH — 80개 유닛, 단서 → 판별 → 해결' },
    reading: { id: 'reading', code: 'Talk in Reading', short: 'Reading', label: '독해', desc: '1지문 1영상 · 카메라 앵글 3단 구조 · 변형 문제' },
    writing: { id: 'writing', code: 'Talk in Writing', short: 'Writing', label: '쓰기', desc: 'Grammar 80유닛 1:1 연계 영작 워크북' },
    listening: { id: 'listening', code: 'Talk in Listening', short: 'Listening', label: '듣기', desc: '4단계 공식 · 받아쓰기 · 쉐도잉' },
    idioms: { id: 'idioms', code: 'Talk in Idioms 100', short: 'Idioms', label: '숙어', desc: '10 PART × 10표현 = 100 이디엄' }
  };

  /* ---------- Talk in Grammar 80유닛 (실제 목차) ---------- */
  var GRAMMAR_BOOKS = {
    B1: {
      code: 'B1', label: 'BOOK 1 · 기초', units: [
        [1, 'be동사', '자기소개·인사·상태 말하기'],
        [2, '일반동사 현재', '일상·취미·습관 말하기'],
        [3, "명령문·Let's", '안내·부탁·제안하기'],
        [4, '현재진행형', '지금 하고 있는 일·전화 통화'],
        [5, '과거시제', '주말·어제 이야기'],
        [6, '과거진행형', '그때 뭐 하고 있었어?'],
        [7, '미래 — will / be going to', '약속·계획·예측 말하기'],
        [8, '조동사 can / could', '능력·허락·부탁 말하기'],
        [9, 'must / have to / should', '꼭 해야 해, 하는 게 좋아'],
        [10, '명사·관사', '쇼핑하며 명사·관사 바르게 쓰기'],
        [11, '대명사', '가리키고 소유 말하기'],
        [12, '수량표현', '얼마나 있는지 묻고 답하기'],
        [13, '형용사·부사', '상태·방법·빈도를 표현하기'],
        [14, '비교급·최상급', '둘을 견주고 가장을 말하기'],
        [15, '전치사', '시간·장소·이동을 나타내기'],
        [16, '접속사', '이유와 연결 말하기'],
        [17, '의문사', '길 묻기·정보 묻기'],
        [18, 'There is/are', '장소 소개하기'],
        [19, '감탄문·부가의문문', '맞장구치기'],
        [20, '종합 복습', '여행 회화 총정리']
      ]
    },
    B2: {
      code: 'B2', label: 'BOOK 2 · 중급', units: [
        [1, '현재완료 경험', '여행 이야기'],
        [2, '현재완료 계속·완료', '최근 소식'],
        [3, '수동태', '안내 방송·설명'],
        [4, 'to부정사 명사적 용법', '희망·계획 말하기'],
        [5, 'to부정사의 형용사적·부사적 용법', '목적 말하기'],
        [6, '동명사', '취미·습관 말하기'],
        [7, '동명사 vs to부정사', '선택 표현'],
        [8, '4형식·5형식', '선물·요청'],
        [9, '접속사 when / if / while', '조건·시간 말하기'],
        [10, '접속사 that / because / so', '의견·이유·결과 말하기'],
        [11, '관계대명사 주격', '사람·사물 설명하기'],
        [12, '관계대명사 목적격·소유격', '생략과 whose'],
        [13, '비교 심화', 'as ~ as · 비교급 강조'],
        [14, '재귀대명사 · it 가주어', '스스로, 그리고 It is ~ to'],
        [15, '부정사 · 동명사 관용표현', 'decide to, enjoy -ing'],
        [16, '과거완료 기초', '먼저 일어난 일 말하기'],
        [17, '조동사 심화 may/might/would', '정중하게 · 조심스럽게 말하기'],
        [18, '분사 현재·과거', '사람·사물 묘사하기'],
        [19, '간접의문문', '정중히 묻기'],
        [20, '종합 복습', '학교생활 회화 (2권 전 범위)']
      ]
    },
    B3: {
      code: 'B3', label: 'BOOK 3 · 고급', units: [
        [1, '관계부사 where·when·why·how', '장소·시간·이유·방법을 설명할 때'],
        [2, '관계대명사 what·계속적 용법', '선행사 없는 what과 콤마 뒤의 설명'],
        [3, '분사구문', '이유와 시간을 짧게 말하기'],
        [4, '가정법 과거', '만약 ~라면, ~할 텐데'],
        [5, '가정법 과거완료', '그때 그랬더라면'],
        [6, 'I wish / as if', '~라면 좋을 텐데, 마치 ~인 것처럼'],
        [7, '수동태 심화', '누가 했는지보다, 무슨 일이 일어났는지가 중요할 때'],
        [8, '시제 일치·간접화법', '남의 말을 내 말로 옮겨 전하기'],
        [9, '강조와 도치', '꼭 짚어 말하고, 순서를 바꿔 힘주기'],
        [10, '부정 표현', '“전혀 아니다”와 “꼭 그런 건 아니다” 구별하기'],
        [11, '병렬·상관접속사 both/either/neither', '선택·비교·취향 말하기'],
        [12, '명사절 that/whether/if', '생각·궁금증·결정 말하기'],
        [13, '형용사절 축약·분사 축약', '간결하게 묘사하기'],
        [14, '부정사 심화 완료부정사·원형부정사', '추측·후회·시키기 말하기'],
        [15, '동명사 심화 의미상 주어·완료동명사', '사과·후회·기억 말하기'],
        [16, '비교 심화', '쇼핑·가격·실력 말하기'],
        [17, '도치·생략·대동사', '강조와 맞장구 회화'],
        [18, '어법 총정리', '내신 빈출 포인트'],
        [19, '서술형 영작 훈련', '서술형 만점 전략'],
        [20, '종합 복습', '토론·발표 회화']
      ]
    },
    HIGH: {
      code: 'HIGH', label: 'HIGH · 고등 영문법', units: [
        [1, '문장의 기본 구조와 5형식 동사', '목적격보어 자리 · 형식 판별'],
        [2, '주어와 동사의 수 일치', '수식어 거품을 걷어 내는 단서'],
        [3, '병렬 구조와 어순', 'and·or·but 앞뒤 짝 맞추기'],
        [4, '시제와 시제 일치 예외', '시간 부사구 · 현재완료 · 시제 일치의 예외'],
        [5, '수동태의 여러 형태', '4·5형식 수동태와 준동사의 수동'],
        [6, '조동사 심화', '조동사+have p.p. · 관용표현'],
        [7, '동사 vs 준동사 자리 판별', '동사 자리는 하나, 준동사는 그 나머지'],
        [8, 'to부정사 심화', '의미상 주어 · 완료 · 원형부정사'],
        [9, '동명사 심화', '동명사 vs to부정사 · 수동 · 완료'],
        [10, '분사와 분사구문', '감정분사 · 주의할 분사구문'],
        [11, '관계대명사', '수일치 · that vs what'],
        [12, '관계부사·전치사+관계대명사', '완전한 절과 불완전한 절의 판별'],
        [13, '계속적 용법·복합관계사', '쉼표와 한정 · whoever/whatever/whichever'],
        [14, '명사절·부사절 접속사 vs 전치사', '절과 구를 이끄는 말의 구별'],
        [15, '형용사 vs 부사·대명사 수일치', '자리와 수식 대상 · one/that/those'],
        [16, '비교 구문 심화', '원급·비교급·배수사·the+비교급'],
        [17, '가정법', '과거·과거완료·혼합 · I wish / as if'],
        [18, '도치와 강조', 'It~that 강조 · 부정어 도치'],
        [19, '생략·동격·삽입·대동사', '반복을 덜어 내는 문장 기법'],
        [20, '고등 내신·수능 어법 총정리', '실전 어법 종합 판별']
      ]
    }
  };

  /* ---------- 문법 핵심 포인트 (유닛별 요약 — 제공된 유닛) ---------- */
  var GRAMMAR_POINTS = {
    'grammar:B1:01': {
      title: 'be동사',
      sub: '자기소개·인사·상태 말하기',
      formula: '주어 + be동사 + 명사 / 형용사 / 전치사구',
      table: {
        head: ['주어', 'be동사', '줄임말', '부정', '의문'],
        rows: [
          ['I', 'am', "I'm", "I'm not", 'Am I ~?'],
          ['He / She / It / 단수 명사', 'is', "he's, she's, it's", "isn't", 'Is he ~?'],
          ['You / We / They / 복수 명사', 'are', "you're, we're, they're", "aren't", 'Are you ~?']
        ]
      },
      notes: [
        'be동사는 “~이다, ~에 있다, ~한 상태이다” — 이름·직업·성격·위치·기분을 말할 때 쓴다.',
        '회화에서는 줄임말이 기본 — I\'m, you\'re, he\'s, isn\'t, aren\'t. 단, Yes, I am. 에서는 am을 줄이지 않는다.',
        '의문문은 be동사를 앞으로 — You are from Songdo. → Are you from Songdo?'
      ],
      examples: [
        ["I'm Mina.", '나는 미나야.'],
        ["She's a good singer.", '그녀는 노래를 잘해.'],
        ['Are you from Songdo?', '송도에서 왔니?']
      ]
    },
    'grammar:HIGH:01': {
      title: '문장의 기본 구조와 5형식 동사',
      sub: '목적격보어 자리 · 형식 판별',
      formula: 'S + V (+ O) (+ OC) — 동사 뒤에 무엇이 오는지로 형식을 판별한다',
      table: {
        head: ['형식', '구조', '대표 동사', '예문'],
        rows: [
          ['1형식', 'S + V', 'arrive, happen, rise', 'The train arrived on time.'],
          ['2형식', 'S + V + SC', 'be, become, seem, look', 'She looks tired today.'],
          ['3형식', 'S + V + O', 'discuss, suggest, explain', 'He suggested a new plan.'],
          ['4형식', 'S + V + IO + DO', 'give, tell, show, offer', 'She sent me a message.'],
          ['5형식', 'S + V + O + OC', 'make, keep, find, consider', 'The news made her happy.']
        ]
      },
      notes: [
        '사역동사 make·let·have는 목적격보어로 동사원형 — get은 to부정사를 쓴다.',
        'have·get + 목적어 + 과거분사 → 목적어가 “~되게 하다”라는 수동의 뜻.',
        'make·see·hear는 수동태가 되면 to가 되살아난다 — be made to 동사원형.'
      ],
      examples: [
        ['I had the mechanic check my car.', '정비사에게 차를 점검받았다.'],
        ['She got her brother to carry the box.', '남동생에게 상자를 옮기게 했다.'],
        ['He was seen to enter the building.', '그는 건물에 들어가는 것이 목격되었다.']
      ]
    }
  };

  /* ---------- Talk in Reading · 초등 U01 「Tiny Pieces」 ---------- */
  var READING_U01 = {
    id: 'reading:u01',
    unit: 'UNIT 01',
    grade: '초5~초6',
    title: 'Tiny Pieces',
    sub: '가장 작은 오리도 먹을 수 있도록 — 민지의 금요일 이야기',
    meta: '100 WORDS · 3 PARAGRAPHS · READ 1 MIN',
    tip: ['주어·동사 먼저 찾기', '시제(현재·과거) 살리기', '끊어 읽은 순서대로 자연스러운 우리말로!'],
    paragraphs: [
      {
        id: 'A', label: '2문장 · 21 WORDS', sents: [
          { id: 'A-1', text: 'Every Friday afternoon, Minji walks to the small park near her house.', chunk: 'Every Friday afternoon, / Minji walks to the small park / near her house.', ko: '매주 금요일 오후, 민지는 집 근처의 작은 공원으로 걸어간다.' },
          { id: 'A-2', text: 'She always brings a paper bag with dry bread.', chunk: 'She always brings / a paper bag / with dry bread.', ko: '그녀는 항상 마른 빵이 든 종이봉투를 가져간다.' }
        ]
      },
      {
        id: 'B', label: '4문장 · 40 WORDS', sents: [
          { id: 'B-1', text: 'Near the pond, three white ducks wait for her.', chunk: 'Near the pond, / three white ducks wait for her.', ko: '연못 근처에서 세 마리 흰 오리가 그녀를 기다린다.' },
          { id: 'B-2', text: 'Minji smiles and sits on the wooden bench.', chunk: 'Minji smiles / and sits on the wooden bench.', ko: '민지는 미소 짓고 나무 벤치에 앉는다.' },
          { id: 'B-3', text: 'She does not throw all the bread at once.', chunk: 'She does not throw / all the bread / at once.', ko: '그녀는 빵을 한꺼번에 다 던지지 않는다.' },
          { id: 'B-4', text: 'Instead, she breaks it into tiny pieces so the smallest duck can eat too.', chunk: 'Instead, / she breaks it into tiny pieces / so the smallest duck can eat too.', ko: '대신, 그녀는 가장 작은 오리도 먹을 수 있도록 빵을 잘게 부순다.' }
        ]
      },
      {
        id: 'C', label: '4문장 · 39 WORDS', sents: [
          { id: 'C-1', text: 'One rainy Friday, Minji did not come.', chunk: 'One rainy Friday, / Minji did not come.', ko: '어느 비 오는 금요일, 민지는 오지 않았다.' },
          { id: 'C-2', text: 'She watched the park from her window and worried about the ducks.', chunk: 'She watched the park / from her window / and worried about the ducks.', ko: '그녀는 창문으로 공원을 바라보며 오리들을 걱정했다.' },
          { id: 'C-3', text: 'The next morning, the sun came out.', chunk: 'The next morning, / the sun came out.', ko: '다음 날 아침, 해가 나왔다.' },
          { id: 'C-4', text: 'When Minji arrived at the pond, a friendly neighbor was already feeding them.', chunk: 'When Minji arrived at the pond, / a friendly neighbor / was already feeding them.', ko: '민지가 연못에 도착했을 때, 친절한 이웃이 이미 그들에게 먹이를 주고 있었다.' }
        ]
      }
    ],
    tf: [
      { q: 'Minji visits the small park every Friday afternoon.', a: true, ev: 'A-1', ex: 'Every Friday afternoon, Minji walks to the small park near her house.' },
      { q: 'Minji throws all the bread to the ducks at once.', a: false, ev: 'B-3', ex: 'She does not throw all the bread at once. — 한꺼번에 다 던지지 않는다.' },
      { q: 'On the rainy Friday, Minji did not worry about the ducks.', a: false, ev: 'C-2', ex: 'She watched the park from her window and worried about the ducks. — 걱정했다.' },
      { q: 'A friendly neighbor was feeding the ducks the next morning.', a: true, ev: 'C-4', ex: 'When Minji arrived at the pond, a friendly neighbor was already feeding them.' }
    ],
    wh: [
      { tag: 'WHO', ko: '연못에서 민지를 기다리는 것은?', q: 'Who waits for Minji near the pond?', accept: ['three white ducks', 'white ducks', 'ducks'], model: 'Three white ducks. (B-1)' },
      { tag: 'WHEN', ko: '민지가 공원에 못 간 날은?', q: 'When did Minji not come to the park?', accept: ['one rainy friday', 'a rainy friday', 'rainy friday', 'on a rainy friday'], model: 'One rainy Friday. (C-1)' },
      { tag: 'WHAT', ko: '민지는 빵을 어떻게 하나요?', q: 'What does Minji do with the bread?', accept: ['breaks it into tiny pieces', 'breaks into tiny pieces', 'break it into tiny pieces', 'tiny pieces'], model: 'She breaks it into tiny pieces. (B-4)' },
      { tag: 'WHY', ko: '민지는 왜 빵을 잘게 부수나요?', q: 'Why does Minji break the bread into tiny pieces?', accept: ['so the smallest duck can eat', 'the smallest duck can eat', 'smallest duck', 'so that the smallest duck can eat'], model: 'So the smallest duck can eat too. (B-4)' }
    ],
    order: [
      { t: 'Minji breaks the bread into tiny pieces.', n: 2 },
      { t: 'A neighbor is already feeding the ducks.', n: 5 },
      { t: 'Minji walks to the park with dry bread.', n: 1 },
      { t: 'On a rainy Friday, Minji does not come.', n: 3 },
      { t: 'Minji worries about the ducks at home.', n: 4 }
    ],
    summary: {
      bank: ['neighbor', 'bread', 'tiny'],
      parts: [
        'Every Friday, Minji brings dry ', ' to three white ducks in the park. She breaks it into ',
        ' pieces so the smallest duck can eat too. One rainy Friday she cannot come, and the next morning a friendly ',
        ' is already feeding them.'
      ],
      answers: ['bread', 'tiny', 'neighbor']
    },
    grammarPoints: [
      { tag: 'G1', name: '빈도부사 always', sent: 'She always brings a paper bag with dry bread.', note: '일반동사 brings 앞에 always! (be동사 뒤에 온다)' },
      { tag: 'G2', name: '부정문 did / does + 동사원형', sent: 'Minji did not come. / She does not throw all the bread.', note: 'did·does 뒤엔 언제나 동사원형!' },
      { tag: 'G3', name: '목적의 so (~하도록)', sent: 'so the smallest duck can eat too.', note: 'so (that) + 주어 + can + 동사원형 = ~하도록' },
      { tag: 'G4', name: '과거진행 was / were + -ing', sent: 'a neighbor was already feeding them.', note: '과거의 어느 시점에 진행 중이던 동작' }
    ],
    words: [
      { w: 'bring', pos: 'v.', ko: '가져오다', ex: 'She always brings a paper bag.' },
      { w: 'dry', pos: 'adj.', ko: '마른, 바싹 마른', ex: 'dry bread' },
      { w: 'instead', pos: 'adv.', ko: '대신에', ex: 'Instead, she breaks it into tiny pieces.' },
      { w: 'piece', pos: 'n.', ko: '조각', ex: 'into tiny pieces' },
      { w: 'worry about', pos: 'phr.', ko: '~을 걱정하다', ex: 'She worried about the ducks.' },
      { w: 'neighbor', pos: 'n.', ko: '이웃', ex: 'a friendly neighbor' },
      { w: 'feed', pos: 'v.', ko: '먹이를 주다', ex: 'feeding them (feed–fed–fed)' },
      { w: 'arrive', pos: 'v.', ko: '도착하다', ex: 'arrived at the pond' }
    ],
    speak: { q: 'Who do you want to help this week?', ko: '이번 주에 누구를 돕고 싶나요? — 민지의 tiny pieces처럼, 오늘 할 수 있는 작은 도움 한 가지를 말해 보세요.', sample: ['I want to help my mom carry the groceries this week.', 'I want to help a new friend at school.'] }
  };

  /* ---------- Talk in Writing · B1 U01 「be동사」 ---------- */
  var WRITING_B1U01 = {
    id: 'writing:b1u01',
    unit: 'UNIT 01',
    book: 'BOOK 1 · PART 1 · 동사의 기초',
    title: 'be동사',
    sub: '자기소개·인사·상태 말하기',
    A: [
      { ko: '나는 우리 오케스트라의 드러머야.', show: ['drummer', 'our', "I'm", 'the', 'orchestra', 'in'], answer: ["I'm", 'the', 'drummer', 'in', 'our', 'orchestra'], accept: ["I'm the drummer in our orchestra", "I am the drummer in our orchestra"] },
      { ko: '우리 새끼 고양이는 전혀 게으르지 않아.', show: ['lazy', "isn't", 'my', 'at all', 'kitten'], answer: ['My', 'kitten', "isn't", 'lazy', 'at all'], accept: ["My kitten isn't lazy at all", "My kitten is not lazy at all"] },
      { ko: '너는 배구부의 주장이니?', show: ['captain', 'team', 'the', 'are', 'you', 'of', 'the', 'volleyball'], answer: ['Are', 'you', 'the', 'captain', 'of', 'the', 'volleyball', 'team'], accept: ['Are you the captain of the volleyball team'] },
      { ko: '내 장갑은 배낭 안에 있어.', show: ['backpack', 'in', 'gloves', 'are', 'the', 'my'], answer: ['My', 'gloves', 'are', 'in', 'the', 'backpack'], accept: ['My gloves are in the backpack'] }
    ],
    B: [
      { ko: '나는 이 합창단의 단원이야.', cond: 'choir / member · 줄임말 사용', accept: ["I'm a member of this choir", "I am a member of this choir", "I'm a member of the choir", "I am a member of the choir"], note: 'a member 어순 — a 누락은 오답!', model: "I'm a member of this choir." },
      { ko: '그 쿠키들은 짜지 않아.', cond: 'cookies / salty · 부정문, 줄임말 사용', accept: ["The cookies aren't salty", 'The cookies are not salty'], note: '복수 주어 → aren\'t. 줄임말 조건을 꼭 지키세요.', model: "The cookies aren't salty." },
      { ko: '이 수족관은 무료입니까?', cond: 'aquarium / free · 의문문으로', accept: ['Is this aquarium free', 'Is the aquarium free'], note: 'Is + 주어 + free? 의문문 어순과 물음표.', model: 'Is this aquarium free?' },
      { ko: '그 베개들은 아주 부드러워.', cond: 'pillows / soft · very 사용, 복수 주어', accept: ['The pillows are very soft'], note: '복수 주어 → are, very를 빠뜨리면 조건 미충족.', model: 'The pillows are very soft.' }
    ],
    C: [
      { wrong: 'My mangoes is in the basket.', accept: ['My mangoes are in the basket'], why: '복수 주어 mangoes → be동사 are.', model: 'My mangoes are in the basket.' },
      { wrong: "My grandma aren't a chef.", accept: ["My grandma isn't a chef", 'My grandma is not a chef'], why: '3인칭 단수 주어 My grandma → 부정은 isn\'t.', model: "My grandma isn't a chef." },
      { wrong: 'Is your socks on the balcony?', accept: ['Are your socks on the balcony'], why: '복수 주어 your socks → 의문문은 Are ~?', model: 'Are your socks on the balcony?' },
      { wrong: 'My bedroom very dirty.', accept: ['My bedroom is very dirty'], why: '형용사 dirty 앞 be동사 is 누락.', model: 'My bedroom is very dirty.' }
    ],
    D: {
      prompts: ['이름·별명 — I\'m ______.', '성격·기분 — I\'m ______. / I\'m not ______.', '좋아하는 것 — I\'m a big fan of ______.'],
      checks: ['be동사(am / is / are)를 주어에 맞게 썼다', '3문장 모두 be동사가 들어 있다', '줄임말(I\'m 등)을 한 번 이상 썼다', '대문자로 시작하고 마침표로 끝냈다', '내 이야기를 3문장으로 다 채웠다'],
      samples: ["I'm Doyun.\nI'm not messy.\nI'm a big fan of chess.", "I'm Somin.\nI'm very tidy.\nI'm a big fan of robotics."]
    }
  };

  /* ---------- Talk in Listening · U01 「The Lost Lunchbox」 ---------- */
  var LISTENING_U01 = {
    id: 'listening:u01',
    unit: 'UNIT 01',
    grade: '초5~중1',
    title: 'The Lost Lunchbox',
    sub: '학교 점심시간, 벤치 아래에서 발견된 급식통 — 대화를 듣고 해결해 봅시다.',
    script: [
      { who: 'Mina', text: 'Jun, is this your lunchbox? I found it under the bench near the gym.', ko: '준아, 이거 너 급식통이니? 체육관 근처 벤치 아래에서 찾았어.' },
      { who: 'Jun', text: "Oh, it's not mine. Wait — it has a small blue sticker. That's Doyun's.", ko: '아, 내 거 아니야. 잠깐 — 작은 파란 스티커가 붙어 있네. 도윤이 거야.' },
      { who: 'Mina', text: 'Should we take it to the office?', ko: '교무실에 갖다 드려야 할까?' },
      { who: 'Jun', text: "The office closes at four. It's already four fifteen.", ko: '교무실은 4시에 닫아. 벌써 4시 15분이야.' },
      { who: 'Mina', text: "Then let's text Doyun. He's in our science class.", ko: '그럼 도윤이한테 문자하자. 우리 과학 시간 같이 듣잖아.' },
      { who: 'Jun', text: "Good idea. He's probably looking for it right now.", ko: '좋아. 지금쯤 찾고 있을걸.' },
      { who: 'Mina', text: "I'll take a photo and send it to the class chat.", ko: '내가 사진 찍어서 반 단체 채팅방에 보낼게.' },
      { who: 'Jun', text: "And I'll wait here in case he comes back.", ko: '그럼 나는 도윤이가 돌아올지 모르니까 여기서 기다릴게.' }
    ],
    step1: [
      { q: 'Who found the lunchbox?', options: ['Mina', 'Jun', 'Doyun'], ans: 0, ex: 'Mina: “Jun, is this your lunchbox? I found it…”' },
      { q: 'Where was the lunchbox?', options: ['in the science class', 'under the bench near the gym', 'at the office'], ans: 1, ex: 'I found it under the bench near the gym.' },
      { q: 'Whose lunchbox is it?', options: ["Jun's", "Doyun's", "Mina's"], ans: 1, ex: "작은 파란 스티커 — That's Doyun's." }
    ],
    step2: [
      { q: "Why can't they take the lunchbox to the office?", options: ['The office is closed for the weekend.', 'The office closes at four, and it is already four fifteen.', 'Doyun already took it back.'], ans: 1, ex: 'The office closes at four. It\'s already four fifteen.' },
      { q: 'What will Mina do?', options: ['Take a photo and send it to the class chat.', 'Wait near the gym.', 'Go to the office tomorrow.'], ans: 0, ex: "I'll take a photo and send it to the class chat." },
      { q: 'What will Jun do?', options: ["Call Doyun's parents.", 'Wait there in case Doyun comes back.', 'Take the lunchbox home.'], ans: 1, ex: "And I'll wait here in case he comes back." }
    ],
    dictation: [
      { text: 'Should we take it to the office?', ko: '교무실에 갖다 드려야 할까?', tip: 'Should we / take it / to the office? — 세 덩어리로 끊어 들어요.' },
      { text: 'The office closes at four.', ko: '교무실은 4시에 닫아.', tip: 'closes at → [클로우지잿] 연음에 주의!' },
      { text: "He's probably looking for it right now.", ko: '그는 지금쯤 찾고 있을걸.', tip: "He's probably → [히즈 프라버블리], looking for it → [루킹 포릿]." }
    ]
  };

  /* ---------- Talk in Idioms 100 · PART 01 (01~10) ---------- */
  var IDIOMS_P1 = {
    id: 'idioms:p1',
    part: 'PART 01',
    partKo: '시작과 결정',
    partEn: 'START & DECIDE',
    range: '01~10',
    items: [
      { no: 1, en: 'cut corners', ipa: '/ˌkʌt ˈkɔːrnərz/', korPhon: '컷 코너즈', ko: '과정을 대충 넘기다, 편법을 쓰다', when: '마감이 코앞인데 품질을 줄이려 할 때 · 부실 공사를 비판할 때', origin: '길을 돌 때 모퉁이를 질러 지름길로 가던 데서 → 수고를 줄이려 과정을 건너뛰다.', ex: 'We cut corners on the schedule, and it showed.', exKo: '우리는 일정에서 대충 넘겼고, 그게 드러났다.', sample: 'We cut corners on the schedule, and it showed.' },
      { no: 2, en: 'play it by ear', ipa: '/ˌpleɪ ɪt baɪ ˈɪr/', korPhon: '플레이 잇 바이 이어', ko: '그때그때 상황을 봐 가며 하다', when: '계획을 미리 확정하기 어려워 가서 보고 정하자고 말할 때', origin: '악보 없이 귀(ear)로 음을 따라 연주하던 재즈 연주자들.', ex: "Let's play it by ear and check the weather first.", exKo: '날 보고 정하자, 먼저 날씨부터 확인하고.', sample: "Let's play it by ear and check the weather first." },
      { no: 3, en: 'call it a day', ipa: '/ˌkɔːl ɪt ə ˈdeɪ/', korPhon: '콜 잇 어 데이', ko: '오늘은 이만 끝내다', when: '더 해도 효율이 없을 때 그만하자고 마무리할 때', origin: '하루 일과가 끝날 때 오늘은 여기까지라고 알리던 종소리에서.', ex: "It's already ten. Let's call it a day.", exKo: '벌써 10시야. 오늘은 이만 끝내자.', sample: "It's already ten. Let's call it a day." },
      { no: 4, en: 'bite the bullet', ipa: '/ˌbaɪt ðə ˈbʊlɪt/', korPhon: '바이트 더 불릿', ko: '이를 악물고 받아들이다', when: '하기 싫지만 더 큰일을 피하려고 결심할 때', origin: '전쟁터에서 마취 없이 수술받으며 총알을 물고 버텼다는 이야기에서.', ex: 'I bit the bullet and booked the dentist.', exKo: '이를 악물고 치과 예약을 했다.', sample: 'I bit the bullet and booked the dentist.' },
      { no: 5, en: 'sleep on it', ipa: '/ˌsliːp ˈɑːn ɪt/', korPhon: '슬립 온 잇', ko: '하룻밤 생각해 보고 결정하다', when: '큰 결정 앞에서 바로 답하지 않고 재고 싶을 때', origin: '결정을 밤잠과 함께 재워 다음 날로 넘긴다는 그림.', ex: "It's a big offer, so I'll sleep on it.", exKo: '큰 제안이니까 하룻밤 생각해 보고 알려 줄게.', sample: "It's a big offer, so I'll sleep on it." },
      { no: 6, en: 'go the extra mile', ipa: '/ˌɡoʊ ði ˌekstrə ˈmaɪl/', korPhon: '고우 더 엑스트러 마일', ko: '기대 이상으로 애쓰다', when: '직원·서비스·친구가 기대보다 더 챙겨 줄 때 칭찬할 때', origin: '1마일을 가라는 사람에게 2마일 가 준다는 성경 구절(마태 5:41)에서.', ex: 'The staff went the extra mile to find my bag.', exKo: '직원들이 내 가방을 찾으려고 기대 이상으로 애썼다.', sample: 'The staff went the extra mile to find my bag.' },
      { no: 7, en: 'get the ball rolling', ipa: '/ɡet ðə ˈbɔːl ˌroʊlɪŋ/', korPhon: '겟 더 볼 롤링', ko: '일을 시작하다, 시동을 걸다', when: '프로젝트·모임·계획을 일단 시작하자고 추진할 때', origin: '공을 굴리기 시작하면 멈추기 어렵다는 데서 → 일단 굴려 놓다.', ex: "Let's get the ball rolling with a quick meeting.", exKo: '짧은 회의로 일단 시작해 보자.', sample: "Let's get the ball rolling with a quick meeting." },
      { no: 8, en: 'back to square one', ipa: '/ˌbæk tə ˌskwer ˈwʌn/', korPhon: '백 투 스퀘어 원', ko: '원점에서 다시 시작하다', when: '계획이 무산돼 처음부터 다시 해야 할 때', origin: '보드게임에서 첫 칸(square one)으로 돌아가던 규칙.', ex: 'They changed the whole plan — back to square one.', exKo: '계획을 통째로 바꿨다 — 원점에서 다시 시작이다.', sample: 'They changed the whole plan — back to square one.' },
      { no: 9, en: 'in the same boat', ipa: '/ɪn ðə ˌseɪm ˈboʊt/', korPhon: '인 더 세임 보우트', ko: '같은 처지에 놓인, 동병상련', when: '상대도 나와 똑같이 어려운 상황일 때 공감하며 위로할 때', origin: '작은 배 한 척에 함께 타면 파도도 함께 견뎌야 한다는 항해 비유.', ex: "You lost yours too? We're in the same boat.", exKo: '너도 잃어버렸다고? 우리 같은 처지네.', sample: "You lost yours too? We're in the same boat." },
      { no: 10, en: 'take it with a grain of salt', ipa: '/ˌteɪk ɪt wɪð ə ˌɡreɪn əv ˈsɔːlt/', korPhon: '테이크 잇 위드 어 그레인 어브 솔트', ko: '걸러 듣다, 곧이곧대로 믿지 않다', when: '출처가 불분명한 정보·과장된 후기·소문을 들었을 때', origin: '고대 로마에서 소금 한 알을 곁들이면 독이 약해진다고 여긴 데서.', ex: 'That old review? Take it with a grain of salt.', exKo: '그 오래된 후기? 걸러 들어.', sample: 'That old review? Take it with a grain of salt.' }
    ]
  };

  /* ---------- 1지문 1영상 스토리보드 (고디식 스토리텔링 대본) ---------- */
  var STORYBOARDS = {
    'reading:u01': {
      kicker: 'Talk in Reading · 초5~초6 · UNIT 01',
      title: 'Tiny Pieces',
      chapters: [
        {
          t: '00:00–00:15', label: 'HOOK · 훅', title: '금요일마다 만나는 오리 세 마리',
          text: '여러분, 만약 금요일마다 만나는 오리 세 마리가 있다면요? 그런데 어느 금요일, 비가 쏟아져서 여러분이 못 나갔어요. 오리들은 어떻게 됐을까요?',
          en: 'What happened to the ducks on that rainy Friday?'
        },
        {
          t: '00:15–00:40', label: 'SCENE · 장면 묘사', title: '와이드샷 → 클로즈업',
          text: '카메라를 와이드샷으로 당겨 봅니다. 금요일 오후, 작은 공원, 종이봉투를 든 민지. 그 안엔 마른 빵. 연못가엔 흰 오리 세 마리가 그녀를 기다립니다. 그런데 클로즈업! 민지는 빵을 한꺼번에 던지지 않아요. Instead, she breaks it into tiny pieces. 왜요? so the smallest duck can eat too — 가장 작은 오리도 먹을 수 있도록.',
          en: 'Instead, she breaks it into tiny pieces so the smallest duck can eat too.'
        },
        {
          t: '00:40–01:00', label: 'TWIST · 반전 포인트', title: '좋은 마음은 혼자 남지 않는다',
          text: '그런데 어느 비 오는 금요일, 민지는 오지 못합니다. 창밖으로 공원을 보며 worried about the ducks. 다음 날 아침, 해가 나고 민지가 연못에 도착했을 때… 반전! A friendly neighbor was already feeding them. 좋은 마음은 혼자 남지 않고, 이웃에게 옮겨 갑니다.',
          en: 'A friendly neighbor was already feeding them.'
        }
      ],
      board: ['Instead — 대신', 'so (~하도록)', 'was already -ing — 과거진행'],
      oneLine: 'Small kindness always finds its way.',
      oneLineKo: '작은 친절은 결국 돌아온다.',
      signature: '때로는 감독처럼, 때로는 배우처럼 — 보는 학생들의 시선을 사로잡는 영어.'
    },
    'writing:b1u01': {
      kicker: 'Talk in Writing · BOOK 1 · UNIT 01',
      title: 'be동사',
      chapters: [
        {
          t: '00:00–00:15', label: 'HOOK · 훅', title: 'My mangoes is in the basket?',
          text: '이 문장, 어디가 틀렸을까요? My mangoes is in the basket. mangoes는 복수 — 그런데 is? 오늘의 주인공 be동사가 주어와 손을 맞추지 못하면 문장 전체가 흔들립니다.',
          en: 'My mangoes is in the basket. → My mangoes are in the basket.'
        },
        {
          t: '00:15–00:40', label: 'SCENE · 장면 묘사', title: 'am · is · are 세 얼굴',
          text: 'I am, He is, They are. 주어가 바뀌면 be동사도 바뀝니다. 회화에서는 I\'m, she\'s, isn\'t처럼 줄임말이 기본. 부정문은 be 뒤에 not, 의문문은 be를 앞으로 보냅니다. Are you the captain of the volleyball team?',
          en: 'I am / He, She, It is / You, We, They are'
        },
        {
          t: '00:40–01:00', label: 'TWIST · 반전 포인트', title: '형용사 앞에서 사라진 is',
          text: '마지막 함정. My bedroom very dirty. 어색하죠? 영어에서는 형용사(dirty) 앞에 be동사 is가 반드시 서야 합니다. My bedroom is very dirty. 오늘은 A 어순 블록 → B 조건 영작 → C 틀린 문장 고치기 → D 내 이야기 3문장으로 완성합니다.',
          en: 'My bedroom is very dirty.'
        }
      ],
      board: ['주어 → be동사 수 일치', '부정·의문 어순', '형용사 앞 be동사'],
      oneLine: 'Be verb is the heartbeat of an English sentence.',
      oneLineKo: 'be동사는 영어 문장의 심장이다.',
      signature: '때로는 감독처럼, 때로는 배우처럼 — 보는 학생들의 시선을 사로잡는 영어.'
    },
    'listening:u01': {
      kicker: 'Talk in Listening · 초5~중1 · UNIT 01',
      title: 'The Lost Lunchbox',
      chapters: [
        {
          t: '00:00–00:15', label: 'HOOK · 훅', title: '벤치 아래에서 발견된 급식통',
          text: '점심시간이 끝난 학교, 체육관 근처 벤치 아래에 급식통 하나가 놓여 있습니다. 미나는 이게 누구 것인지, 그리고 어떻게 돌려줄 수 있을지 알아내야 합니다.',
          en: 'Whose lunchbox is it?'
        },
        {
          t: '00:15–00:40', label: 'SCENE · 장면 묘사', title: '이름이 없어도 단서는 있다',
          text: '준은 자기 것이 아니라고 말합니다. 그런데 급식통에는 작은 파란 스티커. That\'s Doyun\'s. 교무실은 4시에 닫는데 벌써 4시 15분. 그렇다면 남은 방법은? 문자로, 사진으로, 그리고 기다리기로.',
          en: "It has a small blue sticker. That's Doyun's."
        },
        {
          t: '00:40–01:00', label: 'TWIST · 반전 포인트', title: '역할이 나뉘는 순간',
          text: '미나는 사진을 찍어 반 단체 채팅방에 보내고, 준은 도윤이가 돌아올 경우를 대비해 그 자리에서 기다립니다. I\'ll send it. And I\'ll wait here. 듣기 문제에서 자주 나오는 선택지 함정: 교무실은 왜 안 되나요? 닫았으니까요.',
          en: "I'll take a photo and send it to the class chat. / I'll wait here in case he comes back."
        }
      ],
      board: ['names + time clues', 'in case (~할 경우에 대비해)', 'will 의지'],
      oneLine: 'Find the clue, then decide who does what.',
      oneLineKo: '단서를 찾고, 누가 무엇을 할지 정해라.',
      signature: '때로는 감독처럼, 때로는 배우처럼 — 보는 학생들의 시선을 사로잡는 영어.'
    },
    'idioms:p1': {
      kicker: 'Talk in Idioms 100 · PART 01',
      title: '시작과 결정 — START & DECIDE',
      chapters: [
        {
          t: '00:00–00:15', label: 'HOOK · 훅', title: '10개의 표현, 10개의 장면',
          text: '시작할 때, 결정할 때, 포기하고 싶을 때. 원어민이 매일 입에 올리는 표현 10개를 한 편의 이야기처럼 이어 봅니다.',
          en: "Let's get the ball rolling."
        },
        {
          t: '00:15–00:40', label: 'SCENE · 장면 묘사', title: 'cut corners … sleep on it',
          text: '마감이 코앞이면 cut corners — 하지만 점검을 대충 넘기면 실수가 나옵니다. 계획이 불확실하면 play it by ear. 큰 결정 앞에선 sleep on it. 하루를 마무리할 때는 call it a day.',
          en: 'cut corners · play it by ear · sleep on it · call it a day'
        },
        {
          t: '00:40–01:00', label: 'TWIST · 반전 포인트', title: '한 걸음 더 — go the extra mile',
          text: '누군가 기대 이상으로 애써 주면 go the extra mile. 일이 무산되면 back to square one. 같은 처지라면 in the same boat. 소문은 take it with a grain of salt — 걸러 듣습니다.',
          en: 'go the extra mile · back to square one · in the same boat · take it with a grain of salt'
        }
      ],
      board: ['10 idioms · PART 01', '상황 → 표현 → 내 문장', 'One-Line Challenge'],
      oneLine: 'Say it once out loud today.',
      oneLineKo: '오늘 이 표현, 입 밖으로 한 번!',
      signature: '때로는 감독처럼, 때로는 배우처럼 — 보는 학생들의 시선을 사로잡는 영어.'
    }
  };

  /* ---------- Talk in Grammar BOOK 1 · 실제 영상 강의 20편 (MP4) ---------- */
  var B1_VIDEO_DIR = '/learn/media/grammar-b1/';
  /* ffprobe 실측 길이(초) — 플레이리스트 안내용 */
  var B1_VIDEO_SEC = { 1: 77, 2: 79, 3: 83, 4: 82, 5: 95, 6: 71, 7: 75, 8: 73, 9: 75, 10: 88, 11: 78, 12: 84, 13: 83, 14: 85, 15: 85, 16: 75, 17: 93, 18: 71, 19: 75, 20: 91 };

  function b1Video(n) {
    n = +n;
    if (!(n >= 1 && n <= 20)) return null;
    var u = grammarUnit('B1', n);
    if (!u) return null;
    var no = n < 10 ? '0' + n : '' + n;
    return {
      unit: n, no: no, key: 'grammar:B1:' + no, title: u.title, sub: u.sub, sec: B1_VIDEO_SEC[n] || 0,
      src: B1_VIDEO_DIR + 'u' + no + '.mp4', poster: B1_VIDEO_DIR + 'p' + no + '.jpg'
    };
  }
  function b1Videos() {
    var out = [];
    for (var i = 1; i <= 20; i++) { var v = b1Video(i); if (v) out.push(v); }
    return out;
  }
  /* 단위과제(unitKey)에 연결된 실제 영상 — Grammar B1 20유닛 + Writing B1 U01 참고 영상 */
  function videoInfo(key) {
    var p = String(key).split(':');
    if (p[0] === 'grammar' && p[1] === 'B1') return b1Video(p[2]);
    if (p[0] === 'writing' && p[1] === 'b1u01') { var v = b1Video(1); if (v) { v.ref = true; return v; } }
    return null;
  }

  /* ---------- helpers ---------- */
  function vocaUnitKey(vol, day) { return 'voca:' + vol + ':' + day; }
  function grammarUnitKey(book, n) { return 'grammar:' + book + ':' + (n < 10 ? '0' + n : '' + n); }

  function grammarUnit(book, n) {
    var b = GRAMMAR_BOOKS[book]; if (!b) return null;
    for (var i = 0; i < b.units.length; i++) if (b.units[i][0] === +n) return { n: b.units[i][0], title: b.units[i][1], sub: b.units[i][2], book: book };
    return null;
  }

  function unitTitle(key) {
    var p = String(key).split(':');
    if (p[0] === 'voca') return 'Talk in VOCA ' + p[1] + '권 DAY ' + (p[2] < 10 ? '0' + p[2] : p[2]) + ' · ' + VOCA_VOLS[p[1]];
    if (p[0] === 'grammar') {
      var u = grammarUnit(p[1], p[2]);
      return 'Talk in Grammar ' + p[1] + ' U' + p[2] + ' · ' + (u ? u.title : '');
    }
    if (p[0] === 'reading') return 'Talk in Reading U01 · Tiny Pieces';
    if (p[0] === 'writing') return 'Talk in Writing B1 U01 · be동사';
    if (p[0] === 'listening') return 'Talk in Listening U01 · The Lost Lunchbox';
    if (p[0] === 'idioms') return 'Talk in Idioms 100 · PART 01 (' + IDIOMS_P1.range + ')';
    return key;
  }

  function storyboard(key) {
    if (STORYBOARDS[key]) return STORYBOARDS[key];
    var p = String(key).split(':');
    if (p[0] === 'grammar') {
      var u = grammarUnit(p[1], p[2]);
      var kp = GRAMMAR_POINTS[key];
      var title = u ? u.title : '문법 유닛';
      var sub = u ? u.sub : '';
      return {
        kicker: 'Talk in Grammar ' + p[1] + ' · UNIT ' + p[2],
        title: title,
        chapters: [
          { t: '00:00–00:15', label: 'HOOK · 훅', title: '오늘의 단원 — ' + title, text: '이 단원은 “' + sub + '” 장면에서 쓰는 문법을 다룹니다. 질문 하나로 시작합니다. 이 문장에서 형태가 바뀌는 자리는 어디일까요?', en: sub },
          { t: '00:15–00:40', label: 'SCENE · 장면 묘사', title: '단서 → 판별 → 해결', text: 'Talk in Grammar ' + p[1] + ' UNIT ' + p[2] + '의 핵심 표를 따라가며, 문장에서 단서를 먼저 찾고 판별 기준을 세웁니다.' + (kp ? ' 핵심 공식: ' + kp.formula : ''), en: kp ? kp.formula : '' },
          { t: '00:40–01:00', label: 'TWIST · 반전 포인트', title: '시험은 함정 자리를 묻는다', text: '실전에서 틀리는 지점은 “' + sub + '” 장면에서 형태가 바뀌는 순간입니다. 오늘 단서를 눈에 익혀 두면, 낯선 문장에서도 같은 자리를 찾아냅니다.', en: '' }
        ],
        board: kp ? kp.notes.slice(0, 3) : [title, sub, '단서 → 판별 → 해결'],
        oneLine: kp ? kp.formula : title + ' — ' + sub,
        oneLineKo: '오늘의 문법 포인트를 한 문장으로 말할 수 있으면 끝.',
        signature: '때로는 감독처럼, 때로는 배우처럼 — 보는 학생들의 시선을 사로잡는 영어.'
      };
    }
    if (p[0] === 'voca') {
      var vol = p[1], day = p[2];
      return {
        kicker: 'Talk in VOCA · ' + vol + '권 ' + VOCA_VOLS[vol],
        title: vol + '권 DAY ' + (day < 10 ? '0' + day : day),
        voca: { vol: +vol, day: +day },
        chapters: [
          { t: '00:00–00:15', label: 'HOOK · 훅', title: '40단어를 그림 하나로', text: '오늘의 40단어, 그냥 외우면 금방 잊습니다. 오늘의 단어들을 한 장면으로 묶어 봅시다. 먼저 오늘의 DAY ' + day + ' 단어를 플래시카드로 훑어 보세요.', en: '' },
          { t: '00:15–00:40', label: 'SCENE · 장면 묘사', title: '품사 배지와 영영풀이', text: '단어마다 품사 배지(명사·동사·형용사…)와 영영풀이가 붙어 있습니다. 영영풀이를 읽고 뜻을 떠올린 뒤, 한국어 뜻으로 확인하는 순서가 가장 오래 남습니다.', en: '' },
          { t: '00:40–01:00', label: 'TWIST · 반전 포인트', title: '알아요 · 헷갈려요 · 다시 볼래요', text: '아는 단어와 헷갈리는 단어를 골라 담으세요. 헷갈려요·다시 볼래요로 담긴 단어는 오답 노트와 실전 테스트가 다시 물어봅니다.', en: '' }
        ],
        board: ['품사 배지 + 영영풀이', '40단어 · DAY ' + day, 'flip → bucket → test'],
        oneLine: 'Words stick when you sort them.',
        oneLineKo: '단어는 골라 담을 때 오래 남는다.',
        signature: '때로는 감독처럼, 때로는 배우처럼 — 보는 학생들의 시선을 사로잡는 영어.'
      };
    }
    return STORYBOARDS['reading:u01'];
  }

  return {
    VOCA_VOLS: VOCA_VOLS,
    SERIES: SERIES,
    GRAMMAR_BOOKS: GRAMMAR_BOOKS,
    GRAMMAR_POINTS: GRAMMAR_POINTS,
    READING: { u01: READING_U01 },
    WRITING: { b1u01: WRITING_B1U01 },
    LISTENING: { u01: LISTENING_U01 },
    IDIOMS: { p1: IDIOMS_P1 },
    STORYBOARDS: STORYBOARDS,
    B1_VIDEOS: b1Videos(),
    helpers: { vocaUnitKey: vocaUnitKey, grammarUnitKey: grammarUnitKey, grammarUnit: grammarUnit, unitTitle: unitTitle, storyboard: storyboard, b1Video: b1Video, b1Videos: b1Videos, videoInfo: videoInfo }
  };
})();
