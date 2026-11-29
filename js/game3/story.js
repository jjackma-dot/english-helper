// 미션 3 이야기와 공통 내용: 책 5권 · 대사 · 배역 카드(비밀 미션) · 책 입구 낱말 · 도서관 칸 이벤트(밸런스·퀴즈) · 피날레 이야기.
// 원작은 모두 저작권이 끝난 고전(캐럴 · 스티븐슨 · 영국 민담 · 베른 · 콜로디)이고, 장면과 대사는 새로 썼다.

import { T } from './util.js';

export const TITLE3 = { ko: '책 속으로! 사라진 결말', en: 'Into the Books: The Lost Endings' };

/** 말하는 이 (대사 창의 이름·그림) */
export const SPEAKERS3 = {
  narrator: { name: '', e: '📖' },
  quill: { name: 'Quill', ko: '퀼', e: '🪶' },
  blot: { name: 'The Blot', ko: '블롯', e: '🫧' },
  alice: { name: 'Alice', ko: '앨리스', e: '👧' },
  queen: { name: 'Queen of Hearts', ko: '하트 여왕', e: '👑' },
  captain: { name: 'Captain Smollett', ko: '스몰렛 선장', e: '🧑‍✈️' },
  jim: { name: 'Jim Hawkins', ko: '짐 호킨스', e: '👦' },
  giant: { name: 'The Giant', ko: '거인', e: '🧌' },
  jack: { name: 'Jack', ko: '잭', e: '🧒' },
  fogg: { name: 'Phileas Fogg', ko: '필리어스 포그', e: '🎩' },
  pinocchio: { name: 'Pinocchio', ko: '피노키오', e: '🤥' },
};

const L = (who, easy, hard = easy, mood) => ({ who, easy, hard, mood });

export const BOOKS = [
  {
    id: 'alice',
    title: T("Alice's Adventures in Wonderland", '이상한 나라의 앨리스'),
    author: 'Lewis Carroll',
    game: T('Size Potion Line-up', '크기 물약 줄서기'),
    from: 'ito',
    color: '#d94f70',
    gems: ['tiny', 'huge', 'curious'],
    cover: ['🐇', '🎩', '🃏', '😸'],
    vocab: ['rabbit', 'clock', 'hat', 'tea', 'cards', 'cat', 'smile', 'pink'],
    summary: T(
      'Alice falls down a rabbit hole into a strange land. She drinks potions that make her tiny and huge.',
      '앨리스가 토끼 굴에 빠져 이상한 나라에 가요. 물약을 마시면 아주 작아지거나 아주 커져요.'
    ),
    intro: [
      L(
        'narrator',
        T('Down, down, down! You fall into Wonderland.', '아래로, 아래로, 아래로! 이상한 나라에 떨어져요.'),
        T(
          'You tumble down a rabbit hole and land in Wonderland, where nothing makes sense.',
          '토끼 굴로 굴러떨어져 이상한 나라에 도착해요. 여기선 뭐든 말이 안 돼요.'
        )
      ),
      L(
        'queen',
        T('Off with their heads! The potions are all mixed up!', '목을 쳐라! 물약이 전부 뒤섞였어!'),
        T(
          'Off with their heads! The Blot mixed up my potions, and now everyone is the wrong size!',
          '목을 쳐라! 블롯이 물약을 뒤섞어서 모두 크기가 엉망이야!'
        )
      ),
      L(
        'quill',
        T(
          'Line up from smallest to biggest. Then the Queen will be happy!',
          '작은 것부터 큰 것까지 줄을 서자. 그러면 여왕이 기뻐할 거야!'
        ),
        T(
          "Each of you has a secret number. Describe it in English—don't say the number!—and line up from smallest to biggest.",
          '각자 비밀 숫자가 있어. 숫자는 말하지 말고 영어로 표현해서 작은 것부터 줄을 서자.'
        )
      ),
    ],
    outro: [
      L(
        'alice',
        T('Thank you! Now I can wake up from my dream.', '고마워! 이제 꿈에서 깰 수 있어.'),
        T(
          'Thank you! Now my adventure has an ending: I wake up under the tree, safe at home.',
          '고마워! 이제 내 모험에 결말이 생겼어. 나무 아래에서 무사히 깨어나지.'
        )
      ),
      L(
        'blot',
        T('Grr! You found one ending. But I have four more!', '으르르! 결말 하나를 찾았구나. 하지만 네 개가 더 있다!'),
        undefined,
        'angry'
      ),
    ],
  },
  {
    id: 'island',
    title: T('Treasure Island', '보물섬'),
    author: 'Robert Louis Stevenson',
    game: T('Storm on the Deck', '폭풍 속 갑판'),
    from: 'Spaceteam',
    color: '#2f7fb5',
    gems: ['brave', 'storm', 'map'],
    cover: ['🏴‍☠️', '🗺️', '🦜', '🪙'],
    vocab: ['ship', 'map', 'parrot', 'gold', 'pirate', 'sea', 'flag', 'island'],
    summary: T(
      'Jim sails with pirates to find treasure. He has a treasure map with a big X.',
      '짐은 해적들과 함께 보물을 찾아 바다로 떠나요. 커다란 X가 그려진 보물 지도를 갖고 있어요.'
    ),
    intro: [
      L(
        'narrator',
        T('Splash! You land on a pirate ship in a big storm.', '첨벙! 폭풍 속 해적선에 떨어졌어요.'),
        T(
          'Splash! You land on the deck of the Hispaniola, right in the middle of a terrible storm.',
          '첨벙! 끔찍한 폭풍 한가운데, 히스파니올라호 갑판에 떨어졌어요.'
        )
      ),
      L(
        'captain',
        T('All hands on deck! Everyone, take your station!', '모두 갑판으로! 각자 자리로!'),
        T(
          'All hands on deck! The Blot has turned the sky to ink. Every sailor, take your station!',
          '모두 갑판으로! 블롯이 하늘을 잉크로 만들었다. 모두 자기 자리로!'
        )
      ),
      L(
        'quill',
        T(
          "Your order is on your phone, but the button is on a friend's phone. Shout it!",
          '명령은 내 폰에, 장치는 친구 폰에 있어. 크게 외쳐!'
        ),
        T(
          "Orders appear on your screen, but the controls are on your friends' screens. Shout them out—fast!",
          '명령은 내 화면에, 장치는 친구 화면에 있어. 빨리 외쳐!'
        )
      ),
    ],
    outro: [
      L(
        'jim',
        T('Land ho! We found Treasure Island!', '육지다! 보물섬을 찾았어!'),
        T(
          "Land ho! There's the island, and there's the X on the map. Our story can end with the treasure!",
          '육지다! 섬이 보이고 지도에 X도 있어. 우리 이야기는 보물로 끝날 수 있어!'
        )
      ),
      L('blot', T('You were lucky this time!', '이번엔 운이 좋았군!'), undefined, 'angry'),
    ],
  },
  {
    id: 'jack',
    title: T('Jack and the Beanstalk', '잭과 콩나무'),
    author: 'English folk tale',
    game: T('Before the Giant Wakes', '거인이 깨기 전에'),
    from: 'Heads Up · Just One',
    color: '#3f9b4f',
    gems: ['giant', 'golden', 'climb'],
    cover: ['🌱', '🐄', '🧌', '🏰'],
    vocab: ['beanstalk', 'cow', 'giant', 'castle', 'clouds', 'harp', 'gold', 'boy'],
    summary: T(
      'Jack sells his cow for magic beans. A huge beanstalk grows up to a giant’s castle in the clouds.',
      '잭은 소를 팔아 마법 콩을 받아요. 콩나무가 쑥쑥 자라 구름 위 거인의 성까지 닿아요.'
    ),
    intro: [
      L(
        'narrator',
        T('You climb up a giant beanstalk to a castle in the clouds.', '거대한 콩나무를 타고 구름 위 성에 올라가요.')
      ),
      L(
        'giant',
        T('Fee-fi-fo-fum! Zzz…', '피-파이-포-펌! 쿨쿨…'),
        T('Fee-fi-fo-fum… zzz… I smell… zzz…', '피-파이-포-펌… 쿨쿨… 냄새가… 쿨쿨…'),
        'sleep'
      ),
      L(
        'quill',
        T(
          'Shh! The giant is sleeping. Guess the words in the magic mirror before he wakes up!',
          '쉿! 거인이 자고 있어. 깨기 전에 마법 거울 속 낱말을 맞히자!'
        ),
        T(
          'Shh! The magic mirror shows a word to everyone except one guesser. Describe it in English before the giant wakes up!',
          '쉿! 마법 거울은 맞히는 사람만 빼고 모두에게 낱말을 보여 줘. 거인이 깨기 전에 영어로 설명해!'
        )
      ),
    ],
    outro: [
      L(
        'jack',
        T(
          'We got the golden harp! Now I can go home to my mother.',
          '황금 하프를 찾았어! 이제 엄마에게 돌아갈 수 있어.'
        ),
        T(
          'We got the golden harp, and the giant is still snoring! Now my story ends at home with my mother.',
          '황금 하프를 찾았는데 거인은 아직 코를 골아! 이제 내 이야기는 엄마와 함께 집에서 끝나.'
        )
      ),
      L('blot', T('Hmph. You are getting good at this.', '흥. 제법 하는군.'), undefined, 'angry'),
    ],
  },
  {
    id: 'world',
    title: T('Around the World in Eighty Days', '80일간의 세계일주'),
    author: 'Jules Verne',
    game: T('Telegram Relay', '지구 한 바퀴 전보 릴레이'),
    from: 'Gartic Phone',
    color: '#c58a1c',
    gems: ['travel', 'message', 'friends'],
    cover: ['🎈', '🚂', '🐘', '🕰️'],
    vocab: ['balloon', 'train', 'elephant', 'clock', 'map', 'ship', 'hat', 'world'],
    summary: T(
      'Phileas Fogg makes a bet. He must travel around the world in eighty days by train, ship and even elephant!',
      '필리어스 포그는 내기를 해요. 기차와 배, 코끼리까지 타고 80일 만에 세계를 한 바퀴 돌아야 해요!'
    ),
    intro: [
      L('narrator', T('Ding-ding! You are in London, in the year 1872.', '딩동! 1872년 런던이에요.')),
      L(
        'fogg',
        T(
          'I must go around the world in eighty days, but my telegrams are all wrong!',
          '80일 만에 세계를 돌아야 하는데, 전보가 다 엉망이야!'
        ),
        T(
          'I made a bet: around the world in eighty days! But the Blot has scrambled all of my telegrams.',
          '80일 만에 세계 일주를 하겠다고 내기를 했지! 그런데 블롯이 내 전보를 다 뒤섞어 버렸어.'
        )
      ),
      L(
        'quill',
        T(
          "Draw your message. Your friend writes what they see. Let's send it around the world!",
          '전보를 그림으로 그려. 친구가 보고 문장으로 써. 지구 한 바퀴를 돌려 보내자!'
        ),
        T(
          "Draw your secret telegram, then pass it on: picture, sentence, picture, sentence. Let's see if your words survive the trip!",
          '비밀 전보를 그리고 넘겨: 그림, 문장, 그림, 문장. 낱말이 여행에서 살아남는지 보자!'
        )
      ),
    ],
    outro: [
      L(
        'fogg',
        T('Right on time! Thank you, friends!', '딱 맞췄어! 고마워, 친구들!'),
        T('Eighty days exactly—right on time! Thank you, my friends.', '정확히 80일, 딱 맞췄어! 고마워, 친구들.')
      ),
      L('blot', T("One more book… and then I'll stop you!", '한 권 남았다… 거기서 막아 주마!'), undefined, 'angry'),
    ],
  },
  {
    id: 'pinocchio',
    title: T('The Adventures of Pinocchio', '피노키오'),
    author: 'Carlo Collodi',
    game: T('The Liar Puppet Show', '거짓말 인형극'),
    from: 'Liar game · Spyfall',
    color: '#7b5bc4',
    gems: ['truth', 'lie', 'heart'],
    cover: ['🤥', '🧚', '🦗', '🐋'],
    vocab: ['puppet', 'nose', 'fairy', 'cricket', 'whale', 'wood', 'blue', 'boy'],
    summary: T(
      'Geppetto makes a wooden puppet named Pinocchio. When Pinocchio tells a lie, his nose grows longer!',
      '제페토가 나무 인형 피노키오를 만들어요. 피노키오가 거짓말을 하면 코가 길어져요!'
    ),
    intro: [
      L(
        'narrator',
        T(
          "You are in Geppetto's puppet theater. The puppets are dancing.",
          '제페토의 인형극장이에요. 인형들이 춤을 춰요.'
        )
      ),
      L(
        'pinocchio',
        T("Watch out! One of you is the Blot's ink puppet!", '조심해! 너희 중 하나가 블롯의 잉크 인형이야!'),
        T(
          "Watch out! The Blot made an ink puppet that looks just like one of you—and it doesn't know our secret word!",
          '조심해! 블롯이 너희 중 한 명과 똑같은 잉크 인형을 만들었어. 그 인형은 비밀 낱말을 몰라!'
        )
      ),
      L(
        'quill',
        T(
          'Everyone says one sentence about the secret word. Find the ink puppet!',
          '모두 비밀 낱말에 대해 한 문장씩 말해. 잉크 인형을 찾자!'
        ),
        T(
          "Take turns saying one sentence about the secret word. Listen carefully: who doesn't really know it?",
          '차례로 비밀 낱말에 대해 한 문장씩 말해. 잘 들어 봐. 누가 진짜로 모르는 걸까?'
        )
      ),
    ],
    outro: [
      L(
        'pinocchio',
        T("Thank you! I told the truth, and now I'm a real boy!", '고마워! 진실을 말했더니 진짜 아이가 됐어!')
      ),
      L(
        'blot',
        T('Enough! Come to the Last Page… if you dare!', '그만! 마지막 페이지로 와라… 용기가 있다면!'),
        undefined,
        'angry'
      ),
    ],
  },
];

export const ALL_GEMS = BOOKS.flatMap((b) => b.gems);

export const PROLOGUE = [
  L(
    'narrator',
    T('It is late at night in the old city library.', '깊은 밤, 오래된 시립 도서관이에요.'),
    T(
      'It is almost midnight in the old city library, and the last lamp is still on.',
      '자정이 다 된 오래된 시립 도서관, 마지막 등불이 아직 켜져 있어요.'
    )
  ),
  L(
    'narrator',
    T(
      "Suddenly, a book falls from the top shelf. Its title is 'The Last Page'.",
      '갑자기 맨 위 칸에서 책 한 권이 떨어져요. 제목은 《마지막 페이지》.'
    )
  ),
  L(
    'blot',
    T('Ha ha ha! I am the Blot! I will eat every ending!', '하하하! 나는 블롯이다! 모든 결말을 먹어 치우겠다!'),
    T(
      "At last I'm free! I am the Blot, and I will swallow every ending in this library!",
      '드디어 풀려났다! 나는 블롯, 이 도서관의 모든 결말을 삼켜 버리겠다!'
    ),
    'angry'
  ),
  L(
    'narrator',
    T(
      "A big ink monster flies into the books. 'THE END' disappears from five covers!",
      "커다란 잉크 괴물이 책 속으로 날아가요. 다섯 권의 표지에서 'THE END'가 사라져요!"
    )
  ),
  L(
    'quill',
    T("Hello! I'm Quill, the magic pen. Please help me!", '안녕! 나는 마법 깃펜 퀼이야. 도와줘!'),
    T(
      "Hello, friends! I'm Quill, the library's magic pen. Without endings, these stories will fade away. Will you help me?",
      '안녕, 친구들! 나는 도서관의 마법 깃펜 퀼이야. 결말이 없으면 이야기들이 사라져 버려. 도와줄래?'
    )
  ),
  L(
    'quill',
    T("You are the Page Keepers now! Let's jump into the books!", '이제 너희는 책 지킴이야! 책 속으로 뛰어들자!'),
    T(
      'From now on, you are the Page Keepers. Work together, speak English, and win back the five lost endings!',
      '이제부터 너희는 책 지킴이야. 힘을 합치고, 영어로 말하고, 잃어버린 결말 다섯 개를 되찾자!'
    )
  ),
];

export const FINALE_IN = [
  L(
    'narrator',
    T(
      'You jump into the last book. Every page is black with ink.',
      '마지막 책으로 뛰어들어요. 모든 페이지가 잉크로 새까매요.'
    )
  ),
  L(
    'blot',
    T(
      "You took back every ending! Now I'll make an ink storm!",
      '모든 결말을 되찾았구나! 이제 잉크 폭풍을 일으키겠다!'
    ),
    T(
      'You took back every ending! Now feel the power of my ink storm!',
      '모든 결말을 되찾았구나! 이제 내 잉크 폭풍의 힘을 느껴 봐라!'
    ),
    'angry'
  ),
  L(
    'quill',
    T('Use everything we learned! Shout, line up, and be brave!', '배운 걸 전부 쓰자! 외치고, 줄 서고, 용감하게!')
  ),
];

export const FINALE_TWIST = [
  L(
    'blot',
    T("Why do you have endings… and I don't?", '왜 너희는 결말이 있고… 나는 없는 거야?'),
    T(
      'Why does every story have an ending… except mine? Nobody ever finished my story.',
      '왜 모든 이야기에는 결말이 있는데… 내 것만 없지? 아무도 내 이야기를 끝내 주지 않았어.'
    ),
    'sad'
  ),
  L(
    'quill',
    T(
      "The Blot is a story nobody finished. Let's read its story and help it!",
      '블롯은 아무도 끝내 주지 않은 이야기였어. 블롯의 이야기를 읽고 도와주자!'
    ),
    T(
      "Oh! The Blot isn't a monster—it's a story that nobody finished. Let's put its story back together with our golden words.",
      '아! 블롯은 괴물이 아니라 아무도 끝내 주지 않은 이야기였어. 우리가 모은 황금 낱말로 이야기를 다시 맞춰 보자.'
    )
  ),
];

export const FINALE_WRITE = [
  L(
    'quill',
    T(
      "Now let's write the Blot's ending together. Each of you writes one line!",
      '이제 블롯의 결말을 함께 쓰자. 한 사람이 한 줄씩!'
    ),
    T(
      "Now let's give the Blot an ending. Each of you writes one line, and we'll read the whole book together.",
      '이제 블롯에게 결말을 주자. 한 사람이 한 줄씩 쓰고, 다 함께 책을 읽자.'
    )
  ),
];

export const ENDING = [
  L(
    'blot',
    T('My story has an ending! Thank you, Page Keepers!', '내 이야기에 결말이 생겼어! 고마워, 책 지킴이들!'),
    T(
      "My story has an ending at last… and it's a happy one. Thank you, Page Keepers!",
      '드디어 내 이야기에 결말이 생겼어… 그것도 행복한 결말이야. 고마워, 책 지킴이들!'
    ),
    'happy'
  ),
  L(
    'narrator',
    T(
      "The ink turns into golden letters. A new book appears on the shelf: 'The Story of the Blot'.",
      '잉크가 금빛 글자로 바뀌어요. 책장에 새 책이 나타나요: 《블롯 이야기》.'
    )
  ),
  L('quill', T('You wrote a real book! THE END… for now!', '너희가 진짜 책을 썼어! 끝… 지금은!')),
];

/* ---------- 배역 카드: 책마다 네 배역 · 외칠 대사 · 비밀 미션 ---------- */

const R = (name, e, line, mission) => ({ name, e, line, mission });
export const CAST = {
  alice: [
    R(
      T('Alice', '앨리스'),
      '👧',
      T('Curiouser and curiouser!', '점점 더 이상해!'),
      T("Ask one question that starts with 'Why'.", "'Why'로 시작하는 질문을 한 번 하기")
    ),
    R(
      T('White Rabbit', '흰 토끼'),
      '🐇',
      T("Oh dear! I'm late!", '이런! 늦었어!'),
      T("Say 'Hurry up!' once.", "'Hurry up!'을 한 번 말하기")
    ),
    R(
      T('Mad Hatter', '모자 장수'),
      '🎩',
      T('Have some tea!', '차 한잔 해!'),
      T("Use 'bigger' or 'smaller' in a sentence.", "'bigger'나 'smaller'를 넣어 말하기")
    ),
    R(
      T('Queen of Hearts', '하트 여왕'),
      '👑',
      T('Off with their heads!', '목을 쳐라!'),
      T("Say 'Good job!' to a friend.", "친구에게 'Good job!' 말하기")
    ),
  ],
  island: [
    R(
      T('Jim Hawkins', '짐 호킨스'),
      '👦',
      T('Land ho!', '육지다!'),
      T("Shout 'Land ho!' when you reach the island.", "섬에 닿으면 'Land ho!' 외치기")
    ),
    R(
      T('Captain Smollett', '스몰렛 선장'),
      '🧑‍✈️',
      T('All hands on deck!', '모두 갑판으로!'),
      T("Say 'Well done, crew!' after a round.", "판이 끝나면 'Well done, crew!' 말하기")
    ),
    R(
      T('Long John Silver', '롱 존 실버'),
      '🏴‍☠️',
      T('Yo-ho-ho!', '요-호-호!'),
      T("Say 'Aye aye!' two times.", "'Aye aye!'(알았다!)를 두 번 말하기")
    ),
    R(
      T('Captain Flint the Parrot', '앵무새 플린트 선장'),
      '🦜',
      T('Pieces of eight! Pieces of eight!', '은화다! 은화다!'),
      T("Repeat a friend's order like a parrot once.", '친구의 명령을 앵무새처럼 한 번 따라 하기')
    ),
  ],
  jack: [
    R(
      T('Jack', '잭'),
      '🧒',
      T("I'll climb to the top!", '꼭대기까지 올라갈 거야!'),
      T("Say 'Let's go!' to start a turn.", "차례를 시작할 때 'Let's go!' 말하기")
    ),
    R(
      T('The Giant', '거인'),
      '🧌',
      T('Fee-fi-fo-fum!', '피-파이-포-펌!'),
      T("Say 'Fee-fi-fo-fum!' in a giant voice once.", "거인 목소리로 'Fee-fi-fo-fum!' 한 번")
    ),
    R(
      T("Jack's Mother", '잭의 엄마'),
      '👩',
      T('Oh, Jack, you silly boy!', '아이고 잭, 이 녀석아!'),
      T("Say 'Nice try!' when someone misses.", "누가 못 맞히면 'Nice try!' 말하기")
    ),
    R(
      T('The Golden Harp', '황금 하프'),
      '🎶',
      T('La-la-la, help me!', '랄랄라, 도와줘요!'),
      T('Sing one of your clues.', '설명 하나를 노래로 부르기')
    ),
  ],
  world: [
    R(
      T('Phileas Fogg', '필리어스 포그'),
      '🎩',
      T('Around the world in eighty days!', '80일간의 세계 일주!'),
      T("Say 'Right on time!' once.", "'Right on time!'을 한 번 말하기")
    ),
    R(
      T('Passepartout', '파스파르투'),
      '🧳',
      T("Yes, master! I'm ready!", '네, 주인님! 준비됐어요!'),
      T("Say 'hello' in another language.", '다른 나라 말로 인사하기')
    ),
    R(
      T('Detective Fix', '픽스 형사'),
      '🕵️',
      T("I'm watching you!", '지켜보고 있다!'),
      T("Ask 'Are you sure?' once.", "'Are you sure?'를 한 번 묻기")
    ),
    R(
      T('Aouda', '아우다'),
      '👸',
      T('Thank you, my friends!', '고마워요, 친구들!'),
      T("Say 'Thank you!' to the person next to you.", "옆 사람에게 'Thank you!' 말하기")
    ),
  ],
  pinocchio: [
    R(
      T('Pinocchio', '피노키오'),
      '🤥',
      T("I'm a real boy!", '난 진짜 아이야!'),
      T("Say 'I'm telling the truth!' once.", "'I'm telling the truth!'를 한 번 말하기")
    ),
    R(
      T('Geppetto', '제페토'),
      '👴',
      T('Be good, my little boy!', '착하게 지내라, 내 아들아!'),
      T("Say 'I think it's ___' before you vote.", "지목하기 전에 'I think it's ___' 말하기")
    ),
    R(
      T('The Blue Fairy', '파란 요정'),
      '🧚',
      T('Always tell the truth!', '언제나 진실을 말하렴!'),
      T("Say 'Good idea!' to a friend.", "친구에게 'Good idea!' 말하기")
    ),
    R(
      T('The Talking Cricket', '말하는 귀뚜라미'),
      '🦗',
      T('Listen to your heart!', '마음의 소리를 들어!'),
      T("Say 'Let's think!' once.", "'Let's think!'를 한 번 말하기")
    ),
  ],
};

/* ---------- 도서관 칸 이벤트 ---------- */

export const BALANCE = [
  { a: T('be tiny like a mouse', '생쥐처럼 아주 작아지기'), b: T('be huge like a giant', '거인처럼 아주 커지기') },
  { a: T('sail on a pirate ship', '해적선 타고 항해하기'), b: T('fly in a hot air balloon', '열기구 타고 날기') },
  { a: T('talk to animals', '동물과 말하기'), b: T('fly like a bird', '새처럼 날기') },
  {
    a: T('eat only pizza for a week', '일주일 동안 피자만 먹기'),
    b: T('eat only ice cream for a week', '일주일 동안 아이스크림만 먹기'),
  },
  { a: T('live in a castle', '성에서 살기'), b: T('live in a tree house', '나무 위 집에서 살기') },
  {
    a: T('have a dragon as a pet', '용을 반려동물로 키우기'),
    b: T('have a unicorn as a pet', '유니콘을 반려동물로 키우기'),
  },
  { a: T('go to the moon', '달에 가기'), b: T('go to the bottom of the sea', '바다 밑바닥에 가기') },
  { a: T('be invisible', '투명 인간 되기'), b: T('be super fast', '엄청 빨라지기') },
  { a: T('visit the past', '과거로 가기'), b: T('visit the future', '미래로 가기') },
  { a: T('read minds', '마음 읽기'), b: T('stop time', '시간 멈추기') },
];

export const BALANCE_FRAMES = {
  basic: T('I like ___!', '나는 ___가 좋아!'),
  im1: T('I choose ___ because it is fun.', '___를 골랐어, 재미있으니까'),
  im2: T('I would rather ___ because ___.', '나는 ___가 더 좋아, 왜냐하면 ___'),
  im3: T("I'd rather ___. The main reason is that ___.", '나는 ___ 쪽이야. 가장 큰 이유는 ___'),
};

const Q = (q, a, d) => ({ q, a, d });
export const QUIZ = {
  basic: [
    Q(T('Which one is an animal?', '동물은?'), 'cat 🐱', ['cake 🎂', 'car 🚗', 'book 📖']),
    Q(T('What color is the sun?', '해는 무슨 색?'), 'yellow', ['blue', 'green', 'purple']),
    Q(T('Which one can fly?', '날 수 있는 것은?'), 'bird 🐦', ['fish 🐟', 'dog 🐶', 'frog 🐸']),
    Q(T('What do you wear on your head?', '머리에 쓰는 것은?'), 'hat 🎩', ['shoes 👟', 'socks 🧦', 'gloves 🧤']),
    Q(T("Which number is 'three'?", "'three'는 몇?"), '3', ['5', '8', '1']),
    Q(T('Which one is big?', '큰 것은?'), 'elephant 🐘', ['ant 🐜', 'mouse 🐭', 'bee 🐝']),
    Q(T('Which one is food?', '음식은?'), 'apple 🍎', ['ball ⚽', 'hat 🎩', 'tree 🌳']),
    Q(T('What do you read?', '읽는 것은?'), 'a book 📖', ['a cup ☕', 'a ball ⚽', 'a cat 🐱']),
  ],
  im1: [
    Q(T("What is the opposite of 'big'?", "'big'의 반대는?"), 'small', ['tall', 'fast', 'happy']),
    Q(T('Which one is NOT a color?', '색이 아닌 것은?'), 'seven', ['purple', 'orange', 'pink']),
    Q(T('What do you use in the rain?', '비 올 때 쓰는 것은?'), 'umbrella ☂️', ['pencil ✏️', 'pillow 🛏️', 'spoon 🥄']),
    Q(T('Where do fish live?', '물고기는 어디에 살까?'), 'in the water', ['in a tree', 'in the sky', 'in a desk']),
    Q(T("Which word means 'very big'?", "'아주 큰'이라는 뜻은?"), 'huge', ['tiny', 'quiet', 'short']),
    Q(T('Alice followed a rabbit with a ___.', '앨리스는 ___을 든 토끼를 따라갔어요'), 'watch ⌚', [
      'kite 🪁',
      'drum 🥁',
      'boat 🚤',
    ]),
    Q(T('Jack climbed up a ___.', '잭은 ___를 타고 올라갔어요'), 'beanstalk 🌱', [
      'ladder 🪜',
      'mountain ⛰️',
      'rope 🪢',
    ]),
    Q(T("Pinocchio's nose grows when he ___.", '피노키오는 ___ 코가 길어져요'), 'tells a lie', [
      'eats candy',
      'sleeps',
      'sings',
    ]),
  ],
  im2: [
    Q(T("Which word means 'very small'?", "'아주 작은'이라는 뜻은?"), 'tiny', ['giant', 'brave', 'golden']),
    Q(T('Pirates look for ___.', '해적은 ___를 찾아요'), 'treasure', ['homework', 'snow', 'teachers']),
    Q(T('Phileas Fogg went around the world in ___ days.', '포그는 ___일 만에 세계를 돌았어요'), '80', [
      '8',
      '18',
      '100',
    ]),
    Q(T("What is the past tense of 'climb'?", "'climb'의 과거형은?"), 'climbed', ['climbing', 'climbs', 'clumb']),
    Q(T('A ship stops with its ___.', '배는 ___로 멈춰요'), 'anchor ⚓', ['wheel', 'flag', 'bell']),
    Q(T('Which one is a feeling?', '느낌을 나타내는 말은?'), 'lonely', ['purple', 'quickly', 'under']),
    Q(T("The opposite of 'truth' is ___.", "'truth'의 반대는?"), 'lie', ['heart', 'dream', 'friend']),
    Q(T('Which sentence is correct?', '맞는 문장은?'), 'She is taller than me.', [
      'She is more tall than me.',
      'She taller than me.',
      'She is tallest than me.',
    ]),
  ],
  im3: [
    Q(T("'Curious' means ___.", "'curious'의 뜻은?"), 'wanting to know', [
      'very angry',
      'very tired',
      'afraid of water',
    ]),
    Q(T("Which word means the same as 'brave'?", "'brave'와 뜻이 같은 말은?"), 'courageous', [
      'cowardly',
      'sleepy',
      'noisy',
    ]),
    Q(T('Which one is a compound word?', '합성어는?'), 'lighthouse', ['quickly', 'happiness', 'beautiful']),
    Q(T("Who wrote 'Around the World in Eighty Days'?", '《80일간의 세계일주》를 쓴 사람은?'), 'Jules Verne', [
      'Lewis Carroll',
      'Mark Twain',
      'Roald Dahl',
    ]),
    Q(T("Who wrote 'Alice's Adventures in Wonderland'?", '《이상한 나라의 앨리스》를 쓴 사람은?'), 'Lewis Carroll', [
      'Jules Verne',
      'Robert Louis Stevenson',
      'Carlo Collodi',
    ]),
    Q(
      T("Which sentence uses 'because' correctly?", "'because'를 바르게 쓴 문장은?"),
      'I wore a coat because it was cold.',
      ['Because I wore, it was cold a coat.', 'I because wore a coat.', 'Cold because a coat I wore.']
    ),
    Q(T("What is a 'telegram'?", "'telegram'은?"), 'a short message sent by wire', [
      'a kind of train',
      'a heavy box',
      'a weather map',
    ]),
    Q(T("Who wrote 'Treasure Island'?", '《보물섬》을 쓴 사람은?'), 'Robert Louis Stevenson', [
      'Carlo Collodi',
      'Lewis Carroll',
      'Jules Verne',
    ]),
  ],
};

export const EVENT_INFO = {
  balance: { e: '🔥', name: T('Campfire Talk', '캠프파이어 수다'), from: '밸런스 게임' },
  quiz: { e: '❓', name: T('Team Quiz', '팀 퀴즈'), from: 'Quizlet Live' },
  trap: { e: '🖤', name: T('Ink Trap', '잉크 함정'), from: '순발력 미니게임' },
  gift: { e: '⭐', name: T("Quill's Gift", '퀼의 선물'), from: '보너스' },
};

/* ---------- 피날레: 블롯의 이야기 (빈칸은 모은 황금 낱말) ---------- */

// 문단마다 빈칸 두 개. 수준마다 다른 글, 같은 정답
export const BLOT_STORY = [
  {
    blanks: ['tiny', 'curious'],
    text: {
      basic: 'The Blot was a ___ drop of ink. It was very ___. It wanted to read every book.',
      im1: 'Long ago, the Blot was just a ___ drop of ink. It was very ___, so it wanted to know every story.',
      im2: 'Long ago, a writer dropped a ___ drop of ink on an empty page. The drop was ___, so it read every story in the library.',
      im3: 'Long ago, a writer spilled one ___ drop of ink on the last page of a book. The drop was so ___ that it crept from shelf to shelf, reading every story it could find.',
    },
    ko: '아주 작은 잉크 방울 블롯은 궁금한 게 많아서 모든 이야기를 읽었어요.',
  },
  {
    blanks: ['travel', 'message'],
    text: {
      basic: 'The writer went far away to ___. The Blot waited for a ___. It never came.',
      im1: 'One day, the writer had to ___ far away. The Blot waited and waited for a ___, but it never came.',
      im2: 'Then the writer had to ___ to a faraway country. Every night the Blot waited for a ___, but nothing ever came.',
      im3: 'Then the writer left to ___ across the sea and never came back. The Blot waited for a ___ that would tell it how its story ended, but none ever arrived.',
    },
    ko: '작가는 멀리 여행을 떠났고, 블롯은 소식을 기다렸지만 오지 않았어요.',
  },
  {
    blanks: ['huge', 'storm'],
    text: {
      basic: 'The Blot was sad. It got ___. It made a big ink ___.',
      im1: 'The Blot became sad and angry. It grew ___ and started an ink ___ in the library.',
      im2: 'Lonely and angry, the Blot grew ___. It became an ink ___ and swallowed the endings of other books.',
      im3: 'Little by little, its loneliness turned into anger. The Blot grew ___ and raged through the library like an ink ___, swallowing every ending it touched.',
    },
    ko: '외롭고 화가 난 블롯은 아주 커져서 잉크 폭풍이 되어 다른 책의 결말을 삼켰어요.',
  },
  {
    blanks: ['brave', 'heart'],
    text: {
      basic: "But you were ___. You found the Blot's sad ___.",
      im1: 'But the Page Keepers were ___. They listened with their ___ and understood the Blot.',
      im2: 'But the Page Keepers were ___. They listened with their ___ and found the truth: the Blot only wanted an ending of its own.',
      im3: 'But the Page Keepers were ___ enough to stay. They listened with their ___ and discovered the truth: the Blot had never been a monster; it was simply a story that nobody had finished.',
    },
    ko: '하지만 책 지킴이들은 용감했어요. 마음으로 귀 기울여 블롯이 결말을 원했다는 걸 알았어요.',
  },
];

/** 결말 쓰기: 수준별 도움 */
export const ENDING_HELP = {
  basic: {
    task: T('Pick one sentence and read it out loud!', '문장 하나를 골라 소리 내어 읽어요'),
    options: [
      T('The Blot is happy now.', '블롯은 이제 행복해요.'),
      T('The Blot has friends now.', '블롯은 이제 친구가 있어요.'),
      T('The Blot is a book now.', '블롯은 이제 책이 됐어요.'),
    ],
  },
  im1: {
    task: T(
      'Finish the sentence: "Now the Blot is ___ because ___."',
      '"Now the Blot is ___ because ___." 문장을 완성해요'
    ),
    chips: ['happy', 'safe', 'not lonely', 'it has friends', 'it has an ending', 'we helped it'],
    min: 6,
  },
  im2: {
    task: T(
      "Write one sentence about what the Blot does now. Use 'and' or 'because'.",
      "블롯이 이제 무엇을 하는지 한 문장. 'and'나 'because'를 넣어요"
    ),
    min: 7,
    need: ['and', 'because'],
  },
  im3: {
    task: T(
      "Write how the story ends (1–2 sentences). Use 'because' or 'so'.",
      "이야기가 어떻게 끝나는지 1~2문장. 'because'나 'so'를 넣어요"
    ),
    min: 10,
    need: ['because', 'so'],
  },
};

/** 도서관 보드판에서 주사위 굴리기 */
export const ROLL_LINE = T('Roll the dice and see where the path takes you!', '주사위를 굴려 어느 칸으로 갈지 보자!');

/** 황금 낱말 뜻 (피날레 빈칸 고르기) */
export const GEM_KO = {
  tiny: '아주 작은',
  huge: '거대한',
  curious: '궁금한',
  brave: '용감한',
  storm: '폭풍',
  map: '지도',
  giant: '거인',
  golden: '황금의',
  climb: '오르다',
  travel: '여행하다',
  message: '소식·메시지',
  friends: '친구들',
  truth: '진실',
  lie: '거짓말',
  heart: '마음',
};
