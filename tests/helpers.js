import { readFileSync } from 'node:fs';

export const config = JSON.parse(readFileSync(new URL('../config/office.json', import.meta.url), 'utf8'));

export function item(overrides = {}) {
  return {
    id: '2026-12-02-ai-01',
    title: 'AI 상담 보조 도입 확산',
    summary: '여러 기업이 상담사 화면에 AI 답변 추천을 붙이고 있다. 처리 시간이 줄었다는 보고가 이어진다.',
    source: 'Example News',
    url: 'https://example.com/a',
    published: '2026-11-30',
    bot: 'ai',
    industries: ['ecommerce'],
    collected: '2026-12-02',
    ...overrides,
  };
}

export function briefing(overrides = {}) {
  return {
    id: '2026-12-02-briefing',
    type: 'briefing',
    date: '2026-12-02',
    createdAt: '2026-12-02T08:50:00+09:00',
    headline: '한 줄',
    pmNote: '사장님, 좋은 아침이에요! 이번 소식을 정리해 드릴게요.',
    itemIds: [],
    trends: [],
    ideas: [{ title: '아이디어', description: '설명', itemIds: [] }],
    industrySummary: {},
    ...overrides,
  };
}

export function weekly(overrides = {}) {
  return briefing({
    id: '2026-12-05-weekly',
    type: 'weekly',
    date: '2026-12-05',
    trends: [{ tag: 'AI-보조', title: '흐름', body: '설명', itemIds: [] }],
    ideas: [
      { title: '아이디어 A', description: '설명', itemIds: [] },
      { title: '아이디어 B', description: '설명', itemIds: [] },
    ],
    industrySummary: { ecommerce: '요약' },
    ...overrides,
  });
}

export function itemsMap(n) {
  const list = Array.from({ length: n }, (_, i) => item({ id: `i${i}`, url: `https://example.com/${i}` }));
  return { ids: list.map((x) => x.id), map: new Map(list.map((x) => [x.id, x])) };
}
