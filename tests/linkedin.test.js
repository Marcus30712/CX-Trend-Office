import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LI_PLACEHOLDER, wordCount, liCopyText, liShareUrl, itemLinkedinText, replayLine, checkLinkedinDrafts,
} from '../lib/linkedin.js';
import { numbersFoundIn } from '../lib/i18n.js';

const report = { id: '2026-12-12-weekly', type: 'weekly', itemIds: ['i1', 'i2'], trends: [{ itemIds: ['i2'] }] };
const items = new Map([
  ['i1', { id: 'i1', title: '상담사 31%가 반년 안에 떠날 생각', summary: '버린트가 상담사 1,000명에게 물은 결과 31%가 6개월 안에 그만둘 가능성이 높다.', url: 'https://example.com/a' }],
  ['i2', { id: 'i2', title: 'AI 예산 늘렸지만', summary: '리더 53%는 반복 업무가 조금 줄었다고 답했다. 기록 검토는 2~3%뿐.', url: 'https://example.com/b' }],
]);
const config = { replay: { base: 'https://marcus30712.github.io/Contact-Center-Management/', pages: [
  { id: 'recovery-lab', path: 'recovery-lab', title: 'Recovery Lab', kind: 'lab' },
  { id: 'om-sop', path: 'om-sop', title: 'Operation Manager SOP Library', kind: 'guide' },
] } };

const insight = [
  '31% of agents say they may leave within 6 months.',
  '',
  "That number isn't about pay alone. In the Verint survey the top complaints were unrealistic targets and rigid schedules, which are things operations can actually change without a bigger budget.",
  '',
  `${LI_PLACEHOLDER} Fair call distribution and a few minutes to recover after a hard call cost less than replacing someone who walks out.`,
  '',
  '#CustomerExperience #ContactCenter',
].join('\n');
const question = [
  'Most contact center leaders raised AI budgets this year. Only some saw routine work drop.',
  '',
  'Managers review just 2-3% of interaction records, so a lot of what AI changes on the floor goes unseen. Spending is easy to report; impact on the queue is harder to show.',
  '',
  'If you run a contact center, how are you checking whether AI actually took work off your agents? What would you measure first?',
  '',
  '#CustomerExperience #AI',
].join('\n');
const good = () => [
  { text: insight, url: 'https://example.com/a', itemId: 'i1', kind: 'insight', replay: 'recovery-lab' },
  { text: question, url: 'https://example.com/b', itemId: 'i2', kind: 'question' },
];
const check = (drafts) => checkLinkedinDrafts(drafts, report, items, config);

test('wordCount: 해시태그 줄은 빼고, 하이픈·숫자 덩어리는 한 낱말', () => {
  assert.equal(wordCount('Hello world.\n\nA well-known 12-15% gap.\n\n#One #Two'), 6);
  assert.equal(wordCount(''), 0);
});

test('liShareUrl / itemLinkedinText / liCopyText', () => {
  assert.equal(liShareUrl('https://example.com/a?x=1'), 'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fexample.com%2Fa%3Fx%3D1');
  assert.equal(liShareUrl(), 'https://www.linkedin.com/feed/');
  assert.equal(itemLinkedinText('AI budgets rise', 'https://e.com/x'),
    `AI budgets rise\n\n${LI_PLACEHOLDER}\n\nhttps://e.com/x\n\n#CustomerExperience #ContactCenter`);
  // 주소와 CX 2회차 줄은 해시태그 줄 바로 앞에
  assert.equal(liCopyText('Body line.\n\n#A #B', 'https://e.com/x', 'I built a small practice lab for this: https://r'),
    'Body line.\n\nI built a small practice lab for this: https://r\n\nhttps://e.com/x\n\n#A #B');
  assert.equal(liCopyText('Body line.\n\n#A', ''), 'Body line.\n\n#A');
});

test('replayLine: 종류별 한 줄과 ?lang=en 주소, 없는 id는 null', () => {
  assert.equal(replayLine(config, 'recovery-lab'), 'I built a small practice lab for this: https://marcus30712.github.io/Contact-Center-Management/recovery-lab/?lang=en');
  assert.equal(replayLine(config, 'om-sop'), 'I wrote a short step-by-step guide on this: https://marcus30712.github.io/Contact-Center-Management/om-sop/?lang=en');
  assert.equal(replayLine(config, 'nope'), null);
  assert.equal(replayLine(config, undefined), null);
});

test('numbersFoundIn: 영어 글의 숫자는 원문에 있는 값이어야', () => {
  assert.equal(numbersFoundIn('31% of agents within 6 months', '31%가 6개월 안에'), true);
  assert.equal(numbersFoundIn('40% of agents', '31%가 6개월 안에'), false);
  assert.equal(numbersFoundIn('3 million people', '300만 명'), true);
  assert.equal(numbersFoundIn('2-3% of records', '2~3%뿐'), true);
});

test('checkLinkedinDrafts: 좋은 초안은 통과', () => {
  assert.deepEqual(check(good()), []);
});

test('checkLinkedinDrafts: 개수·종류', () => {
  assert.ok(check([good()[0]]).some((e) => e.includes('2개')));
  const two = good(); two[1].kind = 'insight';
  assert.ok(check(two).some((e) => e.includes('insight 1개와 question 1개')));
});

test('checkLinkedinDrafts: 단어 수·첫 줄·문단·해시태그·이모지', () => {
  const cases = [
    [(t) => t.split('\n\n').slice(0, 1).join('\n\n') + '\n\n#A', '60~120단어'],
    [(t) => `${'Very long first line '.repeat(10)}\n\n${t}`, '첫 줄'],
    [(t) => t.replace(/\n\n/g, ' ').replace(' #CustomerExperience', '\n\n#CustomerExperience'), '문단'],
    [(t) => t.replace('#CustomerExperience #ContactCenter', '#A #B #C #D'), '해시태그'],
    [(t) => t.replace('#CustomerExperience #ContactCenter', 'no tags here'), '해시태그'],
    [(t) => t.replace('31% of agents', '🚀🔥 31% of agents'), '이모지'],
  ];
  for (const [f, word] of cases) {
    const d = good(); d[0].text = f(d[0].text);
    assert.ok(check(d).some((e) => e.includes(word)), `${word}: ${check(d).join(' | ')}`);
  }
});

test('checkLinkedinDrafts: 한글·Boss·주소·상투어·지어낸 경험·질문', () => {
  const bad = [
    [(t) => t.replace('That number', '그 숫자'), '한글'],
    [(t) => t.replace('That number', 'Boss, that number'), 'Boss'],
    [(t) => t.replace('That number', 'See https://x.com, that number'), '주소'],
    [(t) => t.replace('That number', "In today's fast-paced world, that number"), '상투어'],
    [(t) => t.replace('That number', 'That game-changer number'), '상투어'],
    [(t) => t.replace(`${LI_PLACEHOLDER} `, 'When I was a team lead, I learned this. '), '경험'],
  ];
  for (const [f, word] of bad) {
    const d = good(); d[0].text = f(d[0].text);
    assert.ok(check(d).some((e) => e.includes(word)), `${word}: ${check(d).join(' | ')}`);
  }
  const q = good(); q[1].text = q[1].text.replace(/\?/g, '.');
  assert.ok(check(q).some((e) => e.includes('물음표')));
});

test('checkLinkedinDrafts: 소식에 없는 숫자, 이 보고서의 소식이 아닌 itemId', () => {
  const d = good(); d[0].text = d[0].text.replace('31% of agents', '45% of agents');
  assert.ok(check(d).some((e) => e.includes('숫자')));
  const e = good(); e[0].itemId = 'zz';
  assert.ok(check(e).some((x) => x.includes('itemId')));
});

test('checkLinkedinDrafts: CX 2회차 연결은 insight에만, 목록에 있는 것, 하나까지', () => {
  const a = good(); a[0].replay = 'nope';
  assert.ok(check(a).some((e) => e.includes('replay')));
  const b = good(); b[1].replay = 'om-sop';
  assert.ok(check(b).some((e) => e.includes('replay')));
  const c = good(); delete c[0].replay;
  assert.deepEqual(check(c), []);
});

test('검토 1: 글자에 붙은 수·24/7·1:1·서수·연도는 근거 숫자 검사에서 뺀다', () => {
  const ko = '상담사 31%가 6개월 안에';
  for (const en of ['31% within 6 months, 24/7 support', '1:1 coaching for 31%', 'Q4 plans for 31%', 'the 1st step for 31%', 'GPT-4 and B2B teams, 31%', 'in 2026, 31%'])
    assert.equal(numbersFoundIn(en, ko), true, en);
  assert.equal(numbersFoundIn('top 3 lessons, 40%', ko), false, '진짜 숫자는 여전히 검사');
});

test('검토 2·4·5·6: 둥근 따옴표, 낱말 경계, 이모지 세기, 물음표 문장', () => {
  const mod = (f, i = 0) => { const d = good(); d[i].text = f(d[i].text); return check(d); };
  assert.ok(mod((t) => t.replace('That number', 'In today’s fast-paced world, that number')).some((e) => e.includes('상투어')));
  assert.ok(mod((t) => t.replace(`${LI_PLACEHOLDER} `, 'I’ve seen this before. ')).some((e) => e.includes('경험')));
  assert.ok(!mod((t) => t.replace('That number', 'Our agents unlocked options and navigate their queues; that number')).some((e) => e.includes('상투어')));
  assert.ok(!mod((t) => t.replace('That number', 'Agentforce™ 👍 that number')).some((e) => e.includes('이모지')));
  assert.ok(!mod((t) => t.replace('That number', '👨‍💻 that number')).some((e) => e.includes('이모지')));
  assert.ok(mod((t) => t.replace('What would you measure first?', 'Is "what?" the right word.').replace('agents?', 'agents.'), 1).some((e) => e.includes('물음표')));
});

// 해외 + 한국 근거 2건 (LOG 31)
const items2 = new Map([...items,
  ['k1', { id: 'k1', bot: 'korea', title: '상담사에게 넘기는 기준을 정한 기업은 8%', summary: 'AI 운영 기업 중 인력을 줄인 곳은 18%였다.', url: 'https://example.kr/k' }],
]);
const report2 = { ...report, itemIds: ['i1', 'i2', 'k1'] };
const pair = [
  '31% of agents say they may leave within 6 months, and in Korea only 8% of companies have a rule for when AI hands over to a person.',
  '',
  "Those two numbers belong together. The first comes from a survey of agents abroad, and the top complaints were unrealistic targets and rigid schedules. The second comes from Korean companies already running AI in support, where 18% cut staff and most did not.",
  '',
  `${LI_PLACEHOLDER} When the easy contacts go to a bot, what reaches people is harder, and a clear handoff rule is one of the few things that makes that load fair.`,
  '',
  '#CustomerExperience #ContactCenter',
].join('\n');
const good2 = () => [
  { text: pair, url: 'https://example.com/a', itemId: 'i1', krItemId: 'k1', krUrl: 'https://example.kr/k', kind: 'insight' },
  { text: question, url: 'https://example.com/b', itemId: 'i2', kind: 'question' },
];
const check2 = (drafts) => checkLinkedinDrafts(drafts, report2, items2, config);

test('해외+한국 2건: 두 소식의 숫자를 함께 쓸 수 있고 80~140단어', () => {
  assert.deepEqual(check2(good2()), []);
  const short = good2(); short[0].text = insight; // 60~120 규칙에 맞는 짧은 글은 2건짜리로는 짧다
  assert.ok(check2(short).some((e) => e.includes('80~140')));
});

test('해외+한국 2건: krItemId는 한국 소식, itemId는 해외 소식이어야 한다', () => {
  const a = good2(); a[0].krItemId = 'i2';
  assert.ok(check2(a).some((e) => e.includes('한국 소식이 아닙니다')));
  const b = good2(); b[0].itemId = 'k1';
  assert.ok(check2(b).some((e) => e.includes('해외 소식')));
  const c = good2(); c[0].krItemId = 'nope';
  assert.ok(check2(c).some((e) => e.includes('krItemId')));
  const d = good2(); d[0].krUrl = 'http://example.kr/k';
  assert.ok(check2(d).some((e) => e.includes('krUrl')));
  const e = good2(); delete e[0].krUrl;
  assert.ok(check2(e).some((x) => x.includes('krUrl')));
});

test('해외+한국 2건: 두 소식 어디에도 없는 숫자는 막는다', () => {
  const a = good2(); a[0].text = pair.replace('18%', '77%');
  assert.ok(check2(a).some((e) => e.includes('근거 소식에 없는 숫자')));
});

test('복사할 글: 해외 주소 다음에 한국 주소가 (Korean) 표시와 함께 붙는다', () => {
  const out = liCopyText('Body.\n\n#A', 'https://example.com/a', null, 'https://example.kr/k');
  assert.equal(out, 'Body.\n\nhttps://example.com/a\nhttps://example.kr/k (Korean)\n\n#A');
  assert.equal(liCopyText('Body.\n\n#A', 'https://example.com/a', null), 'Body.\n\nhttps://example.com/a\n\n#A');
});

// 폰에서는 공유 창 (LOG 32): 설치한 앱의 링크는 로그인 안 된 앱 속 브라우저로 열리기 때문
test('LinkedIn 버튼: 폰(터치 + 공유 가능)은 누를 때마다 공유 창, 컴퓨터는 복사 뒤 열기', async () => {
  const { liOpenMode } = await import('../lib/linkedin.js');
  assert.equal(liOpenMode({ canShare: true, coarse: true, copied: false }), 'share');
  assert.equal(liOpenMode({ canShare: true, coarse: true, copied: true }), 'share');
  assert.equal(liOpenMode({ canShare: true, coarse: false, copied: false }), 'copy');
  assert.equal(liOpenMode({ canShare: false, coarse: true, copied: false }), 'copy');
  assert.equal(liOpenMode({ canShare: false, coarse: false, copied: true }), 'open');
});
