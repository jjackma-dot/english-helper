// 오로라 특급 (미션 2) 이야기·용의자·증거 카드 글. 겁나지 않게: 아무도 다치지 않고, 범인도 나쁜 뜻이 아니다.
// 글은 수준별(Basic·IM1·IM2·IM3)로 다르고, 모든 글에 한국어가 있다(Basic은 늘 보이고 나머지는 버튼으로).

import { LOOKS, caseOf } from './case.js';
import { josa } from '../game/puzzles.js';

export const T = (en, ko) => ({ en, ko });
/** 이야기 한 줄: 쉬운 글(Basic·IM1)과 어려운 글(IM2·IM3) */
export const L = (who, en, ko, enH = en, koH = ko) => ({ who, easy: T(en, ko), hard: T(enH, koH) });
/** 수준별 글 [basic, im1, im2, im3] → lv에 맞는 것 */
export const byLevel = (list, lv) => list[{ basic: 0, im1: 1, im2: 2, im3: 3 }[lv] ?? 1];

export const TITLE2 = T('Aurora Express Mystery', '오로라 특급 미스터리');

/* ---------- 용의자 ---------- */

export const SUSPECTS2 = [
  {
    id: 'mia',
    alibi: T(
      'Mia was feeding a kitten in the linen closet at 10:10.',
      '미아 차장은 10:10에 린넨 창고에서 새끼 고양이에게 우유를 주고 있었어요.'
    ),
    name: 'Conductor Mia',
    short: 'Mia',
    ko: '미아 차장',
    job: T('the train conductor', '열차 차장'),
    color: '#2c3e8f',
    item: T('a big ring of keys', '커다란 열쇠 꾸러미'),
    style: 'strict but warm, very proud of her train, says "All aboard!" and "On my train, everything runs on time."',
    claim: T('in the locomotive with Captain Ivy', '기관실에서 아이비 기관사님과 함께'),
    claimShort: T('the locomotive', '기관실'),
    claimWord: 'locomotive',
    claimEasy: T('I was in the locomotive.', '기관실에 있었어요.'),
    broken: T(
      'Captain Ivy says nobody came into the locomotive all night.',
      '아이비 기관사님: 밤새 기관실에 아무도 오지 않았다.'
    ),
    secret: T(
      'I was hiding a stray kitten in the linen closet and giving it warm milk. Pets are not allowed on my train... so I kept it a secret.',
      '린넨 창고에 길 잃은 새끼 고양이를 숨겨 두고 따뜻한 우유를 주고 있었어요. 기차에 동물은 안 되거든요… 그래서 비밀로 했어요.'
    ),
    secretWord: T('a kitten', '새끼 고양이'),
    hint: T('cat hair and a little bowl of milk by the linen closet', '린넨 창고 옆의 고양이 털과 작은 우유 그릇'),
    hintWord: 'cat hair',
    proof: T(
      'The sleeper attendant saw Mia in the linen closet with a tiny kitten from 10:05 to 10:20.',
      '침대칸 승무원이 10:05부터 10:20까지 린넨 창고에서 새끼 고양이와 있는 미아를 봤다.'
    ),
    trace: T('keys jingling in the dark', '어둠 속에서 짤랑거린 열쇠 소리'),
    traceWord: 'keys',
    motive: T(
      'a note: "The glass is cracked! Keep the diamond safe!"',
      '쪽지: "유리에 금이 갔어! 다이아몬드를 안전하게!"'
    ),
    motiveWord: 'cracked',
    hideout: T('inside her old train lantern', '낡은 기차 랜턴 속'),
    why: [
      T(
        'During the blackout I saw a crack in the glass case. I took the diamond to keep it safe in my office.',
        '정전 때 유리 진열장에 금이 간 걸 봤어요. 다이아몬드를 지키려고 제 사무실로 가져갔어요.'
      ),
      T(
        'Then everyone shouted "Thief!" and I panicked. I am very sorry. It is safe in my lantern.',
        '그런데 모두 "도둑이야!" 하고 외치니까 겁이 났어요. 정말 미안해요. 제 랜턴 안에 안전하게 있어요.'
      ),
    ],
    saw: T('I heard footsteps running past the linen closet.', '린넨 창고 앞으로 뛰어가는 발소리를 들었어요.'),
  },
  {
    id: 'max',
    alibi: T(
      'Max was chasing his rabbit under the Dining car tables at 10:10.',
      '맥스는 10:10에 식당칸 탁자 밑에서 토끼를 쫓고 있었어요.'
    ),
    name: 'Max the Magician',
    short: 'Max',
    ko: '마술사 맥스',
    job: T('a magician', '마술사'),
    color: '#6b2fb3',
    item: T('a top hat full of tricks', '마술 도구가 가득한 실크해트'),
    style: 'dramatic and playful, loves to say "Ta-da!" and "Abracadabra!", speaks like he is on stage.',
    claim: T('in Cabin 3, practicing card tricks', '3번 객실에서 카드 마술 연습을 하며'),
    claimShort: T('Cabin 3', '3번 객실'),
    claimWord: 'Cabin 3',
    claimEasy: T('I was in Cabin 3.', '3번 객실에 있었어요.'),
    broken: T(
      'The attendant checked Cabin 3 at 10:10. It was empty.',
      '승무원이 10:10에 3번 객실을 봤는데 비어 있었다.'
    ),
    secret: T(
      'My rabbit, Snowball, jumped out of my hat and ran away! I was crawling under the Dining car tables to catch her. A magician who loses his rabbit... how embarrassing!',
      '제 토끼 스노볼이 모자에서 뛰쳐나가 도망쳤어요! 식당칸 탁자 밑을 기어 다니며 잡고 있었죠. 토끼를 잃어버린 마술사라니… 창피해요!'
    ),
    secretWord: T('a rabbit', '토끼'),
    hint: T('white fur and bits of carrot under the Dining car tables', '식당칸 탁자 밑의 하얀 털과 당근 조각'),
    hintWord: 'white fur',
    proof: T(
      'The waiter saw Max under a table at 10:10, calling "Snowball, come back!"',
      '웨이터가 10:10에 탁자 밑에서 "스노볼, 돌아와!" 하고 외치는 맥스를 봤다.'
    ),
    trace: T('magic glitter on the floor by the case', '진열장 옆 바닥의 마술용 반짝이 가루'),
    traceWord: 'glitter',
    motive: T(
      'a plan: "THE VANISHING DIAMOND — make it disappear in the dark!"',
      '계획서: "사라지는 다이아몬드 — 어둠 속에서 사라지게!"'
    ),
    motiveWord: 'vanishing',
    hideout: T('inside his top hat', '실크해트 속'),
    why: [
      T(
        'It was going to be my greatest trick: the diamond vanishes in the dark... and appears again at the gala!',
        '최고의 마술이 될 뻔했어요. 어둠 속에서 다이아몬드가 사라졌다가… 축하 파티에서 다시 나타나는 거죠!'
      ),
      T(
        "But nobody knew it was a trick, and everyone got scared. I'm sorry. Ta-da... it's in my top hat.",
        '그런데 아무도 마술인 줄 몰랐고, 모두 무서워했어요. 미안해요. 짜잔… 제 모자 속에 있어요.'
      ),
    ],
    saw: T(
      'I saw a little light moving in the dark, like a tiny flashlight.',
      '어둠 속에서 작은 손전등 같은 빛이 움직이는 걸 봤어요.'
    ),
  },
  {
    id: 'han',
    alibi: T(
      'Dr. Han was watching the aurora from the roof hatch at 10:10.',
      '한 박사는 10:10에 지붕 창에서 오로라를 보고 있었어요.'
    ),
    name: 'Dr. Han',
    short: 'Dr. Han',
    ko: '한 박사',
    job: T('a scientist who studies stars and crystals', '별과 수정을 연구하는 과학자'),
    color: '#55606e',
    item: T('a pocket watch and a UV lamp', '회중시계와 자외선 램프'),
    style: 'calm, polite and very precise, loves facts and numbers, says "Interesting..." and "Precisely."',
    claim: T('in Cabin 5, reading a book', '5번 객실에서 책을 읽으며'),
    claimShort: T('Cabin 5', '5번 객실'),
    claimWord: 'Cabin 5',
    claimEasy: T('I was in Cabin 5.', '5번 객실에 있었어요.'),
    broken: T(
      'The light in Cabin 5 was off from 10:00 to 10:20, and nobody answered the door.',
      '5번 객실은 10:00부터 10:20까지 불이 꺼져 있었고, 문을 두드려도 대답이 없었다.'
    ),
    secret: T(
      'I climbed the ladder to the roof hatch to watch the aurora. Passengers are not allowed up there... but the sky was so beautiful!',
      '오로라를 보려고 지붕 창으로 가는 사다리를 올라갔어요. 승객은 올라가면 안 되지만… 하늘이 너무 아름다웠어요!'
    ),
    secretWord: T('the aurora', '오로라'),
    hint: T('fresh snow on the ladder to the roof hatch', '지붕 창 사다리에 묻은 새 눈'),
    hintWord: 'snow',
    proof: T(
      'Dr. Han\'s notebook says "Aurora sketch, 10:05 to 10:15, roof hatch", and the roof camera saw his flashlight.',
      '한 박사의 공책: "오로라 스케치, 10:05~10:15, 지붕 창". 지붕 카메라에도 그의 손전등 불빛이 찍혔다.'
    ),
    trace: T('a pocket watch ticking next to the case', '진열장 옆에서 똑딱거린 회중시계 소리'),
    traceWord: 'ticking',
    motive: T('a memo: "Is it a meteorite? Test it under UV light!"', '메모: "운석일까? 자외선으로 실험해 보자!"'),
    motiveWord: 'meteorite',
    hideout: T('in the box of his UV lamp', '자외선 램프 상자 속'),
    why: [
      T(
        'I believe the Aurora Diamond is a piece of a meteorite. I only wanted to test it under my UV lamp.',
        '오로라 다이아몬드는 운석 조각이라고 믿어요. 자외선 램프로 잠깐 실험해 보고 싶었을 뿐이에요.'
      ),
      T(
        'It was wrong to take it without asking. I apologize. It is in my lamp box — and it IS a meteorite!',
        '묻지 않고 가져간 건 잘못이었어요. 사과할게요. 램프 상자에 있어요. 그리고 진짜 운석이 맞았어요!'
      ),
    ],
    saw: T(
      'I heard the display case click open at exactly 10:10.',
      '정확히 10:10에 진열장이 딸깍 열리는 소리를 들었어요.'
    ),
  },
  {
    id: 'leo',
    alibi: T(
      'Leo was eating cake in the Sleeper car corridor at 10:10.',
      '레오는 10:10에 침대칸 복도에서 케이크를 먹고 있었어요.'
    ),
    name: 'Chef Leo',
    short: 'Leo',
    ko: '요리사 레오',
    job: T('the chef of the Dining car', '식당칸 요리사'),
    color: '#f2f2f2',
    item: T('a whisk and a piping bag', '거품기와 짤주머니'),
    style: 'cheerful and loud, talks about food all the time, says "Magnifico!" and "Delicious!"',
    claim: T('in the kitchen, cooking tomato soup', '주방에서 토마토 수프를 끓이며'),
    claimShort: T('the kitchen', '주방'),
    claimWord: 'kitchen',
    claimEasy: T('I was in the kitchen.', '주방에 있었어요.'),
    broken: T(
      'The kitchen door was locked from 9:50 to 10:20. Nobody was inside.',
      '주방 문은 9:50부터 10:20까지 잠겨 있었다. 안에는 아무도 없었다.'
    ),
    secret: T(
      'I was in the Sleeper car corridor, secretly eating the VIP strawberry cake. It was too delicious to wait!',
      '침대칸 복도에서 VIP 손님용 딸기 케이크를 몰래 먹고 있었어요. 너무 맛있어 보여서 참을 수가 없었어요!'
    ),
    secretWord: T('strawberry cake', '딸기 케이크'),
    hint: T('strawberry jam on a Sleeper car door handle', '침대칸 문손잡이에 묻은 딸기잼'),
    hintWord: 'jam',
    proof: T(
      'The sleeper attendant saw Leo eating cake in the corridor at 10:10 — with cream on his nose!',
      '침대칸 승무원이 10:10에 복도에서 코에 크림을 묻힌 채 케이크를 먹는 레오를 봤다!'
    ),
    trace: T('the smell of vanilla frosting in the dark', '어둠 속에서 풍긴 바닐라 크림 냄새'),
    traceWord: 'vanilla',
    motive: T(
      'a sketch: "AURORA CAKE — a glowing green jewel on top!"',
      '그림: "오로라 케이크 — 위에 빛나는 초록 보석!"'
    ),
    motiveWord: 'cake',
    hideout: T('inside a cream puff in the kitchen', '주방의 슈크림 빵 속'),
    why: [
      T(
        'I wanted to make an "Aurora Cake" that glows like the diamond. I only borrowed it to look at its colors!',
        '다이아몬드처럼 빛나는 "오로라 케이크"를 만들고 싶었어요. 색깔을 보려고 잠깐 빌린 거예요!'
      ),
      T(
        "Then everyone was so upset, and I was scared to say it. I'm sorry! It's safe... inside a cream puff.",
        '그런데 모두 너무 속상해해서 말하기가 무서웠어요. 미안해요! 안전하게… 슈크림 빵 속에 있어요.'
      ),
    ],
    saw: T(
      'I saw a shadow near the Observation car door, right after the lights came back.',
      '불이 다시 켜진 직후 전망칸 문 근처에서 그림자를 봤어요.'
    ),
  },
  {
    id: 'ruby',
    alibi: T(
      'Ruby was looking for her earring under the Dining car seats at 10:10.',
      '루비는 10:10에 식당칸 의자 밑에서 귀걸이를 찾고 있었어요.'
    ),
    name: 'Ruby the Jewel Expert',
    short: 'Ruby',
    ko: '보석 감정사 루비',
    job: T('a jewel expert', '보석 감정사'),
    color: '#c0233c',
    item: T("a jeweler's loupe (a tiny magnifying glass)", '보석 감정용 작은 돋보기(루페)'),
    style: 'elegant and sharp, a bit dramatic, says "Darling!" and "How fascinating."',
    claim: T('on the back platform, getting some fresh air', '맨 뒤 난간에서 바람을 쐬며'),
    claimShort: T('the back platform', '맨 뒤 난간'),
    claimWord: 'back platform',
    claimEasy: T('I was on the back platform.', '맨 뒤 난간에 있었어요.'),
    broken: T(
      'The back platform door was frozen shut all night. Nobody could open it.',
      '맨 뒤 난간 문은 밤새 얼어붙어 아무도 열 수 없었다.'
    ),
    secret: T(
      'I lost my lucky earring, so I was crawling under the Dining car seats to find it. Not very elegant, darling!',
      '행운의 귀걸이를 잃어버려서 식당칸 의자 밑을 기어 다니며 찾고 있었어요. 별로 우아하지 않죠!'
    ),
    secretWord: T('her lucky earring', '행운의 귀걸이'),
    hint: T('one sparkly earring under a Dining car seat', '식당칸 의자 밑의 반짝이는 귀걸이 한 짝'),
    hintWord: 'earring',
    proof: T(
      'The waiter helped Ruby look for her earring under the seats from 10:05 to 10:15.',
      '웨이터가 10:05부터 10:15까지 루비와 함께 의자 밑에서 귀걸이를 찾았다.'
    ),
    trace: T('a tiny magnifying lens left on the case', '진열장 위에 남은 작은 돋보기 렌즈'),
    traceWord: 'lens',
    motive: T(
      'a note: "Is the diamond real? Check it with my loupe."',
      '쪽지: "진짜 다이아몬드일까? 돋보기로 확인하자."'
    ),
    motiveWord: 'real',
    hideout: T('in her loupe case', '돋보기 케이스 속'),
    why: [
      T(
        'I thought the diamond on display might be a fake. I took it to check it with my loupe, darling.',
        '진열된 다이아몬드가 가짜일지도 모른다고 생각했어요. 돋보기로 확인하려고 가져갔어요.'
      ),
      T(
        "It's real, by the way! I should have asked first. I'm truly sorry. It's in my loupe case.",
        '참고로 진짜예요! 먼저 물어봤어야 했는데. 정말 미안해요. 제 돋보기 케이스에 있어요.'
      ),
    ],
    saw: T(
      'I noticed the alarm on the case was switched off before the tunnel.',
      '터널에 들어가기 전에 진열장 경보기가 꺼져 있는 걸 봤어요.'
    ),
  },
  {
    id: 'toby',
    alibi: T(
      'Toby was taking photos of the engine room door at 10:10.',
      '토비는 10:10에 기관실 문 사진을 찍고 있었어요.'
    ),
    name: 'Toby the Train Fan',
    short: 'Toby',
    ko: '기차 덕후 토비',
    job: T('a 12-year-old train fan', '기차를 정말 좋아하는 12살 승객'),
    color: '#f2b705',
    item: T('a camera and a sketchbook', '카메라와 스케치북'),
    style: 'excited and fast-talking, knows every train fact, says "Did you know...?" and "So cool!"',
    claim: T('at my window seat in the Sleeper car, drawing the aurora', '침대칸 창가 자리에서 오로라를 그리며'),
    claimShort: T('his window seat', '창가 자리'),
    claimWord: 'window seat',
    claimEasy: T('I was at my window seat.', '창가 자리에 있었어요.'),
    broken: T(
      "The attendant says Toby's window seat was empty at 10:10. Only his sketchbook was there.",
      '승무원: 10:10에 토비의 창가 자리는 비어 있었고, 스케치북만 놓여 있었다.'
    ),
    secret: T(
      "I sneaked to the front of the train to take photos of the engine room door. Kids are not allowed there... please don't tell my mom!",
      '기관실 문 사진을 찍으려고 기차 앞쪽으로 몰래 갔어요. 어린이는 가면 안 되는 곳이라… 엄마한테 말하지 마세요!'
    ),
    secretWord: T('engine photos', '기관실 사진'),
    hint: T('a memory card full of engine photos', '기관실 사진이 가득한 메모리 카드'),
    hintWord: 'photos',
    proof: T(
      "Toby's camera has photos of the engine room door taken at 10:09, 10:10 and 10:11.",
      '토비의 카메라에 10:09, 10:10, 10:11에 찍은 기관실 문 사진이 있다.'
    ),
    trace: T('a camera click right before the lights came back', '불이 켜지기 직전에 들린 카메라 찰칵 소리'),
    traceWord: 'camera',
    motive: T(
      'a list: "To photograph: 1. the engine 2. the diamond glowing in the dark!"',
      '목록: "찍을 것: 1. 기관실 2. 어둠 속에서 빛나는 다이아몬드!"'
    ),
    motiveWord: 'glowing',
    hideout: T('in his camera bag', '카메라 가방 속'),
    why: [
      T(
        'Did you know the Aurora Diamond glows in the dark? I just wanted one close look and one photo in the tunnel!',
        '오로라 다이아몬드가 어둠 속에서 빛나는 거 알아요? 터널에서 가까이 한 번 보고 사진 한 장 찍고 싶었어요!'
      ),
      T(
        'Then the lights came on and I got scared. I am really, really sorry. It is in my camera bag.',
        '그런데 불이 켜지니까 무서워졌어요. 정말, 정말 미안해요. 제 카메라 가방에 있어요.'
      ),
    ],
    saw: T(
      'I heard a door slam at the back of the Observation car.',
      '전망칸 뒤쪽에서 문이 쾅 닫히는 소리를 들었어요.'
    ),
  },
];

export const suspect2 = (id) => SUSPECTS2.find((s) => s.id === id);

/* ---------- 겉모습 특징 (증거 카드 · 용의자 표) ---------- */

export const TRAIT_TEXT = {
  tall: {
    yes: T('tall', '키가 큼'),
    no: T('short', '키가 작음'),
    icon: '📏',
    name: T('height', '키'),
  },
  boots: {
    yes: T('boots', '부츠'),
    no: T('shoes', '구두·운동화'),
    icon: '👢',
    name: T('shoes', '신발'),
  },
  gloves: {
    yes: T('gloves', '장갑을 낌'),
    no: T('no gloves', '맨손'),
    icon: '🧤',
    name: T('hands', '손'),
  },
};

/** 그 특징에 대한 증거 글 (범인의 값으로) */
function traitCard(trait, value, lv) {
  if (trait === 'tall')
    return value
      ? byLevel(
          [
            T('The shadow was TALL.', '그림자가 키가 컸어요.'),
            T('The camera saw a tall shadow at 10:10.', '10:10에 카메라에 키 큰 그림자가 찍혔어요.'),
            T(
              'The security camera shows a tall shadow next to the display case at 10:10.',
              '보안 카메라에 10:10에 진열장 옆의 키 큰 그림자가 찍혀 있어요.'
            ),
            T(
              'The security camera caught a tall shadow by the display case at 10:10, so the thief must be a tall person.',
              '보안 카메라가 10:10에 진열장 옆의 키 큰 그림자를 찍었어요. 그러니 범인은 키가 큰 사람이 틀림없어요.'
            ),
          ],
          lv
        )
      : byLevel(
          [
            T('The shadow was SHORT.', '그림자가 키가 작았어요.'),
            T('The camera saw a short shadow at 10:10.', '10:10에 카메라에 키 작은 그림자가 찍혔어요.'),
            T(
              'The security camera shows a short shadow next to the display case at 10:10.',
              '보안 카메라에 10:10에 진열장 옆의 키 작은 그림자가 찍혀 있어요.'
            ),
            T(
              'The security camera caught a short shadow by the display case at 10:10, so the thief must be a short person.',
              '보안 카메라가 10:10에 진열장 옆의 키 작은 그림자를 찍었어요. 그러니 범인은 키가 작은 사람이 틀림없어요.'
            ),
          ],
          lv
        );
  if (trait === 'boots')
    return value
      ? byLevel(
          [
            T('BOOTS! I found boot prints.', '부츠! 부츠 발자국을 찾았어요.'),
            T('There were muddy boot prints by the case.', '진열장 옆에 진흙 묻은 부츠 발자국이 있었어요.'),
            T(
              'I found muddy boot prints going from the display case to the back door.',
              '진열장에서 뒷문 쪽으로 이어진 진흙 부츠 발자국을 찾았어요.'
            ),
            T(
              'Muddy boot prints lead from the display case to the back door, so the thief was wearing boots.',
              '진흙 부츠 발자국이 진열장에서 뒷문까지 이어져 있어요. 그러니 범인은 부츠를 신고 있었어요.'
            ),
          ],
          lv
        )
      : byLevel(
          [
            T('SHOES! Not boots.', '구두예요! 부츠가 아니에요.'),
            T(
              'There were small shoe prints by the case. Not boots.',
              '진열장 옆에 작은 신발 자국이 있었어요. 부츠가 아니에요.'
            ),
            T(
              'I found flat shoe prints by the display case. They are not boot prints.',
              '진열장 옆에서 납작한 신발 자국을 찾았어요. 부츠 자국이 아니에요.'
            ),
            T(
              'The prints by the display case are flat shoe prints, not boots, so the thief was not wearing boots.',
              '진열장 옆 자국은 부츠가 아니라 납작한 신발 자국이에요. 그러니 범인은 부츠를 신지 않았어요.'
            ),
          ],
          lv
        );
  return value
    ? byLevel(
        [
          T('No fingerprints! The thief wore GLOVES.', '지문이 없어요! 범인은 장갑을 꼈어요.'),
          T(
            'There were no fingerprints on the glass. The thief wore gloves.',
            '유리에 지문이 하나도 없었어요. 범인은 장갑을 꼈어요.'
          ),
          T(
            'I checked the glass for fingerprints, but there were none. The thief wore gloves.',
            '유리에서 지문을 찾아봤지만 하나도 없었어요. 범인은 장갑을 꼈어요.'
          ),
          T(
            'There are no fingerprints at all on the glass, even though the thief touched it, so the thief must have worn gloves.',
            '범인이 유리를 만졌는데도 지문이 하나도 없어요. 그러니 범인은 장갑을 꼈던 게 틀림없어요.'
          ),
        ],
        lv
      )
    : byLevel(
        [
          T('FINGERPRINTS! No gloves.', '지문이 있어요! 장갑을 안 꼈어요.'),
          T('There were fresh fingerprints on the glass. No gloves.', '유리에 새 지문이 있었어요. 장갑을 안 꼈어요.'),
          T(
            'I found fresh fingerprints on the glass. The thief did not wear gloves.',
            '유리에서 새 지문을 찾았어요. 범인은 장갑을 끼지 않았어요.'
          ),
          T(
            'There are fresh fingerprints on the glass, so the thief touched it with bare hands, not gloves.',
            '유리에 새 지문이 있어요. 그러니 범인은 장갑이 아니라 맨손으로 만졌어요.'
          ),
        ],
        lv
      );
}

const TRAIT_CATCH = {
  tall: {
    q: T('What was the shadow like?', '그림자가 어땠다고 했나요?'),
    options: ['tall', 'short', 'round', 'thin'],
    answer: (v) => (v ? 'tall' : 'short'),
    kw: (v) => (v ? ['tall', 'shadow', 'camera'] : ['short', 'shadow', 'camera']),
  },
  boots: {
    q: T('What kind of prints did they find?', '어떤 발자국을 찾았다고 했나요?'),
    options: ['boots', 'shoes', 'slippers', 'paws'],
    answer: (v) => (v ? 'boots' : 'shoes'),
    kw: (v) => (v ? ['boots', 'prints', 'door'] : ['shoes', 'prints', 'not']),
  },
  gloves: {
    q: T('What did they find on the glass?', '유리에서 무엇을 알아냈다고 했나요?'),
    options: ['gloves', 'fingerprints', 'rings', 'paint'],
    answer: (v) => (v ? 'gloves' : 'fingerprints'),
    kw: (v) => (v ? ['gloves', 'fingerprints', 'glass'] : ['fingerprints', 'glass', 'hands']),
  },
};

/* ---------- 증거 카드 ---------- */

/** 섞어 4개 고르기 (정답 + 다른 것 3개, 순서는 고정 규칙으로) */
function fourOptions(answer, pool) {
  const rest = pool.filter((x) => x !== answer);
  const pickd = [answer, ...rest.slice(0, 3)];
  // 정답 자리를 글자 수로 돌린다 (늘 첫 번째가 정답이면 안 되므로)
  const k = answer.length % 4;
  return [...pickd.slice(1, 1 + k), answer, ...pickd.slice(1 + k)];
}

/**
 * 회의 m의 카드 k 내용 (그 카드를 받은 사람의 수준 lv로)
 * @returns {{kind: string, title: T, text: T, keywords: string[], catch: {q: T, options: string[], answer: string}, icon: string}}
 */
export function cardContent(seed, m, kind, lv) {
  const kase = caseOf(seed);
  const c = suspect2(kase.culprit);
  const hh = suspect2(kase.herring);
  const others = (exclude) => SUSPECTS2.filter((s) => !exclude.includes(s.id));
  const hard = lv === 'im2' || lv === 'im3';
  switch (kind) {
    case 'trait': {
      const t = kase.order[m];
      const v = LOOKS[c.id][t];
      const tc = TRAIT_CATCH[t];
      return {
        kind,
        icon: TRAIT_TEXT[t].icon,
        title: T('Evidence from the crime scene', '사건 현장의 흔적'),
        text: traitCard(t, v, lv),
        keywords: tc.kw(v),
        catch: { q: tc.q, options: tc.options, answer: tc.answer(v) },
        trait: t,
      };
    }
    case 'time':
      return {
        kind,
        icon: '⏱️',
        title: T('The blackout', '정전 시각'),
        text: byLevel(
          [
            T('Lights OFF at 10:10. ON at 10:11. Only one minute!', '10:10에 불이 꺼지고 10:11에 켜졌어요. 딱 1분!'),
            T(
              'The lights went off at 10:10 and came on at 10:11. Only one minute!',
              '불은 10:10에 꺼지고 10:11에 켜졌어요. 딱 1분이에요!'
            ),
            T(
              "Dr. Han's watch and the tunnel sign agree: the lights were off from 10:10 to 10:11. The thief had only one minute.",
              '한 박사의 시계와 터널 표지판이 같아요: 불은 10:10부터 10:11까지 꺼져 있었어요. 범인에게는 1분밖에 없었어요.'
            ),
            T(
              'The lights were off for exactly one minute, from 10:10 to 10:11, so the thief must have been close to the Observation car.',
              '불은 10:10부터 10:11까지 딱 1분 꺼져 있었어요. 그러니 범인은 전망칸 가까이에 있었던 게 틀림없어요.'
            ),
          ],
          lv
        ),
        keywords: ['10:10', 'one minute', 'lights'],
        catch: {
          q: T('How long were the lights off?', '불이 얼마 동안 꺼져 있었다고 했나요?'),
          options: ['five minutes', 'one minute', 'one hour', 'ten minutes'],
          answer: 'one minute',
        },
      };
    case 'claimC':
    case 'claimH': {
      const s = kind === 'claimC' ? c : hh;
      const places = SUSPECTS2.map((x) => x.claimWord);
      return {
        kind,
        icon: '🗣️',
        title: T(`What ${s.short} says`, `${s.ko}의 말`),
        text: hard
          ? T(
              `I asked ${s.short} where they were at 10:10. ${s.short} said: "I was ${s.claim.en}."`,
              `${s.ko}에게 10:10에 어디 있었는지 물었어요. "${s.claim.ko} 있었어요."라고 했어요.`
            )
          : T(`${s.short} says: "${s.claimEasy.en}"`, `${s.ko}: "${s.claimEasy.ko}"`),
        keywords: [s.short, s.claimWord, '10:10'],
        catch: {
          q: T(`Where did ${s.short} say they were?`, `${josa(s.ko, '은', '는')} 어디에 있었다고 했나요?`),
          options: fourOptions(s.claimWord, places),
          answer: s.claimWord,
        },
        about: s.id,
      };
    }
    case 'breakC':
    case 'breakH': {
      const s = kind === 'breakC' ? c : hh;
      const names = others([s.id]).map((x) => x.short);
      return {
        kind,
        icon: '📋',
        title: T('A record that does not match', '말과 맞지 않는 기록'),
        text: hard
          ? T(
              `${s.short} said they were ${s.claim.en}. But: ${s.broken.en} So ${s.short} is not telling the truth.`,
              `${josa(s.ko, '은', '는')} ${s.claim.ko} 있었다고 했어요. 하지만: ${s.broken.ko} 그러니 ${josa(s.ko, '은', '는')} 사실을 말하지 않고 있어요.`
            )
          : T(`${s.broken.en} ${s.short} was NOT there!`, `${s.broken.ko} ${josa(s.ko, '은', '는')} 거기 없었어요!`),
        keywords: [s.short, 'not', s.claimWord],
        catch: {
          q: T('Whose words do not match the record?', '누구의 말이 기록과 맞지 않나요?'),
          options: fourOptions(s.short, [s.short, ...names]),
          answer: s.short,
        },
        about: s.id,
      };
    }
    case 'hintH':
      return {
        kind,
        icon: '🔍',
        title: T('Something strange', '이상한 흔적'),
        text: hard
          ? T(
              `I found ${hh.hint.en}. Somebody was there during the blackout — but who, and why?`,
              `${josa(hh.hint.ko, '을', '를')} 찾았어요. 정전 동안 누군가 거기 있었어요. 누구였고, 왜였을까요?`
            )
          : T(`I found ${hh.hint.en}.`, `${josa(hh.hint.ko, '을', '를')} 찾았어요.`),
        keywords: [hh.hintWord, 'found'],
        catch: {
          q: T('What did they find?', '무엇을 찾았다고 했나요?'),
          options: fourOptions(
            hh.hintWord,
            SUSPECTS2.map((x) => x.hintWord)
          ),
          answer: hh.hintWord,
        },
        about: hh.id,
      };
    case 'proofH':
      return {
        kind,
        icon: '✅',
        title: T(`${hh.short}'s secret`, `${hh.ko}의 비밀`),
        text: hard
          ? T(
              `${hh.proof.en} So ${hh.short} was not at the display case.`,
              `${hh.proof.ko} 그러니 ${josa(hh.ko, '은', '는')} 진열장에 있지 않았어요.`
            )
          : T(hh.proof.en, hh.proof.ko),
        keywords: [hh.short, hh.secretWord.en.replace(/^(a |her |the )/, ''), '10:10'],
        catch: {
          q: T(`What was ${hh.short}'s secret about?`, `${hh.ko}의 비밀은 무엇에 관한 것이었나요?`),
          options: fourOptions(
            hh.secretWord.en,
            SUSPECTS2.map((x) => x.secretWord.en)
          ),
          answer: hh.secretWord.en,
        },
        about: hh.id,
      };
    case 'trace':
      return {
        kind,
        icon: '👂',
        title: T('In the dark...', '어둠 속에서…'),
        text: hard
          ? T(
              `A passenger near the display case noticed ${c.trace.en} during the blackout. Whose could that be?`,
              `진열장 가까이 있던 승객이 정전 동안 ${josa(c.trace.ko, '을', '를')} 알아챘어요. 누구의 것일까요?`
            )
          : T(`Someone noticed ${c.trace.en}.`, `누군가 ${josa(c.trace.ko, '을', '를')} 알아챘어요.`),
        keywords: [c.traceWord, 'dark'],
        catch: {
          q: T('What did someone notice in the dark?', '어둠 속에서 누군가 무엇을 알아챘나요?'),
          options: fourOptions(
            c.traceWord,
            SUSPECTS2.map((x) => x.traceWord)
          ),
          answer: c.traceWord,
        },
        about: c.id,
      };
    case 'motive':
      return {
        kind,
        icon: '📝',
        title: T('A note by the empty case', '빈 진열장 옆의 쪽지'),
        text: hard
          ? T(`Under the empty display case I found ${c.motive.en}`, `빈 진열장 밑에서 찾았어요 → ${c.motive.ko}`)
          : T(`I found ${c.motive.en}`, `찾았어요 → ${c.motive.ko}`),
        keywords: [c.motiveWord, 'note'],
        catch: {
          q: T('What word was on the note?', '쪽지에 어떤 말이 있었나요?'),
          options: fourOptions(
            c.motiveWord,
            SUSPECTS2.map((x) => x.motiveWord)
          ),
          answer: c.motiveWord,
        },
        about: c.id,
      };
    default:
      throw new Error(`알 수 없는 카드: ${kind}`);
  }
}

/* ---------- 이야기 ---------- */

export const PROLOGUE2 = [
  L(
    'narrator',
    '10:00 PM. The Aurora Express is crossing the snowy mountains.',
    '밤 10시. 오로라 특급이 눈 덮인 산을 건너고 있어요.',
    '10:00 PM. The Aurora Express glides across the snowy Northern Mountains under a green, glowing sky.',
    '밤 10시. 오로라 특급이 초록빛으로 일렁이는 하늘 아래, 눈 덮인 북쪽 산맥을 미끄러지듯 달려요.'
  ),
  L(
    'ivy',
    "Welcome, Junior Detectives! I'm Captain Ivy. The Aurora Diamond is on our train tonight!",
    '어서 와요, 주니어 탐정단! 저는 아이비 기관사예요. 오늘 밤 오로라 다이아몬드가 우리 기차에 있어요!',
    "Welcome aboard, Junior Detectives! I'm Captain Ivy. Tonight the famous Aurora Diamond is on display in our Observation car. It glows in the dark!",
    '어서 와요, 주니어 탐정단! 저는 아이비 기관사예요. 오늘 밤 그 유명한 오로라 다이아몬드가 전망칸에 전시돼 있어요. 어둠 속에서 빛나는 보석이죠!'
  ),
  L(
    'narrator',
    '10:10 PM. The train goes into a long tunnel. The lights go OUT!',
    '밤 10시 10분. 기차가 긴 터널에 들어가요. 불이 꺼져요!',
    'At 10:10 PM the train roars into the long Frostgate Tunnel... and every light goes out.',
    '밤 10시 10분, 기차가 긴 서리문 터널로 들어서고… 모든 불이 꺼져요.'
  ),
  L(
    'narrator',
    'One minute later, the lights come back on.',
    '1분 뒤, 불이 다시 켜져요.',
    'Exactly one minute later, the lights flicker back on.',
    '정확히 1분 뒤, 불이 깜빡이며 다시 켜져요.'
  ),
  L(
    'ivy',
    'Detectives! The diamond is GONE! And the doors between the cars are locked!',
    '탐정단! 다이아몬드가 사라졌어요! 그리고 칸 사이 문들이 잠겼어요!',
    'Detectives, come in! The display case is empty — the diamond is gone! And someone has locked the doors between the cars.',
    '탐정단, 응답하세요! 진열장이 비었어요. 다이아몬드가 사라졌어요! 그리고 누군가 칸 사이 문들을 잠가 버렸어요.'
  ),
  L(
    'ivy',
    'The thief is still on the train. We get to Frostgate Station at 6 AM.',
    '범인은 아직 기차 안에 있어요. 서리문 역에는 아침 6시에 도착해요.',
    'The thief is still on board. Nobody can get off before Frostgate Station at 6 AM — so that is our deadline.',
    '범인은 아직 기차 안에 있어요. 아침 6시 서리문 역 전에는 아무도 내릴 수 없죠. 그때까지가 우리의 시간이에요.'
  ),
  L(
    'ivy',
    'Open the doors car by car. In every tunnel, look for evidence. Then have a meeting!',
    '칸마다 문을 열어요. 터널마다 증거를 찾고, 회의를 해요!',
    'Unlock the cars one by one. In every tunnel, use your detective skills to find evidence, then hold a detective meeting. Find the thief before the station!',
    '칸을 하나씩 열어요. 터널마다 탐정 기술로 증거를 찾고, 탐정 회의를 열어요. 역에 닿기 전에 범인을 찾아요!'
  ),
];

export const CARS = [
  {
    id: 'baggage',
    title: T('Baggage Car', '화물칸'),
    word: ['SNOW', 'LAMP', 'BELL', 'COAL', 'RAIL', 'ICED'],
    intro: [
      L(
        'narrator',
        'You are in the Baggage car. It is dark and cold. The door is locked!',
        '여기는 화물칸이에요. 어둡고 추워요. 문이 잠겼어요!',
        "You're in the Baggage car: dark, cold and full of old trunks. The door to the next car is locked with a four-letter code.",
        '여기는 화물칸. 어둡고 춥고 낡은 트렁크가 가득해요. 다음 칸으로 가는 문은 네 글자 암호로 잠겨 있어요.'
      ),
      L(
        'ivy',
        'Use your flashlight. Each of you has a job. Talk to your team!',
        '손전등을 써요. 모두 할 일이 있어요. 팀과 이야기해요!',
        'Use your flashlight and look around. Every detective has a job here, and the answers are on different phones — so talk to each other!',
        '손전등으로 둘러봐요. 탐정마다 할 일이 있고 답은 서로 다른 폰에 있어요. 그러니 서로 이야기해요!'
      ),
    ],
  },
  {
    id: 'dining',
    title: T('Dining Car', '식당칸'),
    word: ['CAKE', 'SOUP', 'MENU', 'PLUM', 'TART', 'BUNS'],
    intro: [
      L(
        'narrator',
        'The Dining car smells like soup and cake. Nobody is here.',
        '식당칸에서 수프와 케이크 냄새가 나요. 아무도 없어요.',
        'The Dining car still smells of tomato soup and strawberry cake. Half-finished cups of cocoa sit on the tables — everyone left in a hurry.',
        '식당칸에는 아직 토마토 수프와 딸기 케이크 냄새가 나요. 탁자마다 마시다 만 코코아 잔이 있어요. 모두 급히 떠났나 봐요.'
      ),
    ],
  },
  {
    id: 'sleeper',
    title: T('Sleeper Car', '침대칸'),
    word: ['MOON', 'STAR', 'BEDS', 'DOZE', 'GLOW', 'NAPS'],
    intro: [
      L(
        'narrator',
        'The Sleeper car is quiet. The passengers are in their cabins.',
        '침대칸은 조용해요. 승객들은 객실에 있어요.',
        'In the Sleeper car, the corridor is narrow and silent. Behind each door, a passenger is pretending to sleep.',
        '침대칸 복도는 좁고 조용해요. 문마다 승객이 자는 척하고 있어요.'
      ),
      L(
        'ivy',
        'Be careful. The corridor has security lasers!',
        '조심해요. 복도에 보안 레이저가 있어요!',
        'Careful — the corridor security lasers are switched on. Only the map can show you a safe way.',
        '조심해요. 복도 보안 레이저가 켜져 있어요. 지도만 안전한 길을 알려 줄 수 있어요.'
      ),
    ],
  },
];

export const TUNNEL = [
  L(
    'narrator',
    'Another tunnel! The lights go dark. Use your detective skill!',
    '또 터널이에요! 불이 어두워져요. 탐정 기술을 써요!',
    'The train dives into another tunnel and the lights fade. This is your moment — each detective, use your special skill!',
    '기차가 또 터널로 들어가고 불이 흐려져요. 지금이에요. 탐정마다 자기 기술을 써요!'
  ),
];

export const MEETING_INTRO = [
  L(
    'ivy',
    'Detective meeting! Take turns. Tell your evidence in English.',
    '탐정 회의예요! 차례대로 증거를 영어로 말해요.',
    'Time for a detective meeting! Take turns and report your evidence in English. Listeners — catch the key word!',
    '탐정 회의 시간이에요! 차례대로 증거를 영어로 보고해요. 듣는 사람은 핵심 낱말을 잡아요!'
  ),
];

export const FINALE_INTRO2 = [
  L(
    'narrator',
    'The Observation car! The empty glass case is here. All six passengers are waiting.',
    '전망칸이에요! 빈 유리 진열장이 있어요. 승객 여섯 명이 모두 기다려요.',
    'At last — the Observation car, with its glass roof and the empty display case. All six passengers are here, looking nervous.',
    '드디어 전망칸이에요. 유리 지붕 아래 빈 진열장이 있고, 승객 여섯 명이 모두 긴장한 얼굴로 기다리고 있어요.'
  ),
  L(
    'ivy',
    'Search the crime scene. Then the last meeting. Then catch the thief!',
    '사건 현장을 살펴요. 그다음 마지막 회의, 그리고 범인을 잡아요!',
    'Search the crime scene one last time. Then hold the final meeting — and name the thief!',
    '마지막으로 사건 현장을 살펴요. 그리고 마지막 회의를 열고, 범인을 지목해요!'
  ),
];

/** 마지막 지목 뒤 범인의 반박: 붉은 청어에게 뒤집어씌운다 */
export function defense2(culprit, herring) {
  const hh = suspect2(herring);
  return L(
    culprit,
    `Not me! ${hh.short} lied too!`,
    `나 아니야! ${hh.ko}도 거짓말했잖아!`,
    `It wasn't me! ${hh.short} lied about where they were, too. Maybe ${hh.short} took it!`,
    `나 아니에요! ${hh.ko}도 어디 있었는지 거짓말했잖아요. ${josa(hh.ko, '이', '가')} 가져갔을지도 몰라요!`
  );
}

/** 반박에 맞설 증거 고르기: 붉은 청어의 비밀 증거 · 범인과 다른 겉모습 · (틀린 것) */
export function counters(culprit, herring) {
  const hh = suspect2(herring);
  const t3 = TRAITS_DIFF(culprit, herring);
  const cv = LOOKS[culprit][t3];
  const hv = LOOKS[herring][t3];
  const traitLine = {
    tall: T(
      `The shadow was ${cv ? 'tall' : 'short'}, but ${hh.short} is ${hv ? 'tall' : 'short'}.`,
      `그림자는 ${cv ? '키가 컸는데' : '키가 작았는데'}, ${josa(hh.ko, '은', '는')} ${hv ? '키가 커요' : '키가 작아요'}.`
    ),
    boots: T(
      `The thief wore ${cv ? 'boots' : 'flat shoes'}, but ${hh.short} wears ${hv ? 'boots' : 'shoes'}.`,
      `범인은 ${cv ? '부츠를' : '납작한 신발을'} 신었는데, ${josa(hh.ko, '은', '는')} ${hv ? '부츠를' : '구두를'} 신어요.`
    ),
    gloves: T(
      cv
        ? `The thief wore gloves, but ${hh.short} has bare hands.`
        : `The thief left fingerprints, but ${hh.short} wears gloves.`,
      cv
        ? `범인은 장갑을 꼈는데, ${josa(hh.ko, '은', '는')} 맨손이에요.`
        : `범인은 지문을 남겼는데, ${josa(hh.ko, '은', '는')} 장갑을 껴요.`
    ),
  }[t3];
  return [
    { id: 'proof', ok: true, text: hh.alibi },
    { id: 'trait', ok: true, text: traitLine },
    {
      id: 'quiet',
      ok: false,
      text: T(`${hh.short} looked very nervous today.`, `${josa(hh.ko, '은', '는')} 오늘 아주 긴장해 보였어요.`),
    },
  ];
}
const TRAITS_DIFF = (a, b) => ['tall', 'boots', 'gloves'].find((t) => LOOKS[a][t] !== LOOKS[b][t]);

export const confession2 = (culprit) => {
  const c = suspect2(culprit);
  return c.why.map((t, i) => ({ who: culprit, easy: t, hard: t, mood: i ? 'sad' : 'nervous' }));
};

export function ending2(culprit) {
  const c = suspect2(culprit);
  return [
    L(
      'ivy',
      `We found the diamond ${c.hideout.en}! Thank you, detectives!`,
      `다이아몬드를 찾았어요. ${c.hideout.ko}에 있었어요! 고마워요, 탐정단!`,
      `The Aurora Diamond was ${c.hideout.en} all along. Wonderful work, detectives!`,
      `오로라 다이아몬드는 내내 ${c.hideout.ko}에 있었어요. 정말 훌륭해요, 탐정단!`
    ),
    L(
      'narrator',
      `${c.short} says sorry to everyone. Everyone forgives ${c.short}.`,
      `${josa(c.ko, '이', '가')} 모두에게 사과해요. 모두 ${josa(c.ko, '을', '를')} 용서해요.`,
      `${c.short} apologizes to every passenger, and Captain Ivy decides to give a second chance.`,
      `${josa(c.ko, '이', '가')} 승객 모두에게 사과하고, 아이비 기관사님은 다시 기회를 주기로 해요.`
    ),
    L(
      'narrator',
      '6:00 AM. The sun comes up. The train arrives at Frostgate Station!',
      '아침 6시. 해가 떠요. 기차가 서리문 역에 도착해요!',
      '6:00 AM. The sky turns pink over the snow as the Aurora Express pulls into Frostgate Station — right on time.',
      '아침 6시. 눈밭 위 하늘이 분홍빛으로 물들고, 오로라 특급이 정시에 서리문 역으로 들어서요.'
    ),
    L(
      'ivy',
      'Case closed! You are real detectives!',
      '사건 해결! 여러분은 진짜 탐정이에요!',
      'Case closed! The Junior Detectives Club has cracked the Aurora Express mystery!',
      '사건 해결! 주니어 탐정단이 오로라 특급 미스터리를 풀었어요!'
    ),
  ];
}

/** 수료증의 사건의 전말 */
export function timeline2(culprit, herring) {
  const c = suspect2(culprit);
  const hh = suspect2(herring);
  return [
    {
      time: '10:05',
      text: T(
        `${hh.short} slipped away to keep a secret (${hh.secretWord.en}).`,
        `${josa(hh.ko, '이', '가')} 비밀을 지키러 자리를 비웠다 (비밀: ${hh.secretWord.ko}).`
      ),
      herring: true,
    },
    {
      time: '10:09',
      text: T(`${c.short} quietly went to the Observation car.`, `${josa(c.ko, '이', '가')} 몰래 전망칸으로 갔다.`),
    },
    {
      time: '10:10',
      text: T(
        `Lights out! ${c.short} took the Aurora Diamond.`,
        `불이 꺼졌다! ${josa(c.ko, '이', '가')} 오로라 다이아몬드를 가져갔다.`
      ),
    },
    {
      time: '10:11',
      text: T(
        `Lights on. ${c.short} hid it ${c.hideout.en}.`,
        `불이 켜졌다. ${josa(c.ko, '이', '가')} 그것을 ${c.hideout.ko}에 숨겼다.`
      ),
    },
    {
      time: '10:12',
      text: T(
        `${c.short} locked the doors between the cars to buy time.`,
        `${josa(c.ko, '이', '가')} 시간을 벌려고 칸 사이 문을 잠갔다.`
      ),
    },
    {
      time: '10:30',
      text: T(
        `${c.short} told everyone, "${c.claimEasy.en}" — but it was not true.`,
        `${josa(c.ko, '은', '는')} 모두에게 "${c.claimEasy.ko}"라고 했지만, 사실이 아니었다.`
      ),
    },
    {
      time: '06:00',
      text: T(
        'The Junior Detectives solved the case at Frostgate Station.',
        '주니어 탐정단이 서리문 역에서 사건을 해결했다.'
      ),
    },
  ];
}

/* ---------- 마지막 회의의 심문 질문 ---------- */

export const QUESTIONS2 = [
  {
    id: 'where',
    q: T('Where were you at 10:10?', '10시 10분에 어디 있었어요?'),
    qh: T(
      'Where exactly were you when the lights went out at 10:10?',
      '10시 10분에 불이 꺼졌을 때 정확히 어디 있었어요?'
    ),
  },
  {
    id: 'saw',
    q: T('Did you see anything strange?', '이상한 것을 봤어요?'),
    qh: T('Did you see or hear anything strange during the blackout?', '정전 동안 이상한 것을 보거나 들었어요?'),
  },
  {
    id: 'truth',
    q: T('The record says you were not there!', '기록에는 거기 없었다고 나와요!'),
    qh: T(
      "The records don't match what you told us. Please tell us the truth.",
      '말한 것과 기록이 맞지 않아요. 사실대로 말해 주세요.'
    ),
  },
];

/** 심문 대답 (카드로 묻기 · AI가 없을 때) */
export function answer2(id, qid, { culprit, herring }) {
  const s = suspect2(id);
  if (qid === 'where') return T(`I was ${s.claim.en}.`, `${s.claim.ko} 있었어요.`);
  if (qid === 'saw')
    return id === culprit
      ? T('Me? No, I saw nothing. Nothing at all!', '저요? 아뇨, 아무것도 못 봤어요. 정말 아무것도요!')
      : s.saw;
  if (id === herring) return s.secret;
  if (id === culprit)
    return T(
      'Th-the record is wrong! I was there, I promise... Ask someone else!',
      '기, 기록이 틀렸어요! 저는 거기 있었어요, 정말이에요… 다른 사람한테 물어봐요!'
    );
  return T(
    'Check your notes, detective — the evidence already cleared me!',
    '수첩을 보세요, 탐정님. 증거로 저는 이미 풀려났잖아요!'
  );
}
