import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canTransitionStatus,
  deduplicateFeedItems,
  filterArticles,
  isPrivateOrLocalHostname,
  sanitizeUrl,
  validateArticleInput,
} from './editorial';
import { DISTRICTS, getProvinceByDistrict } from '../data/nepalGeography';
import type { Article } from '../types/news';

function makeArticle(overrides: Partial<Article>): Article {
  return {
    id: 1,
    slug: 'test-slug',
    originalHeadline: 'Original Headline',
    nepaliHeadline: 'संसदको विशेष अधिवेशनबारे राष्ट्रपतिद्वारा परामर्श',
    subheadline: 'उपशीर्षक',
    summary: 'राष्ट्रपति रामचन्द्र पौडेलले विपक्षी दलका नेताहरूसँग परामर्श गर्नुभएको छ।',
    body: 'विस्तृत विवरण।',
    originalSource: 'OnlineKhabar',
    originalUrl: 'https://www.onlinekhabar.com/example',
    originalAuthor: 'राजनीति डेस्क',
    category: 'राजनीति',
    provinceId: 'bagmati',
    districtId: 'kathmandu',
    municipality: 'काठमाडौँ महानगरपालिका',
    locality: 'शीतलनिवास',
    featuredImage: '/src/assets/images/example.jpg',
    imageCaption: 'शीतलनिवास',
    imageSource: 'नेपाल समाचार',
    imageCredit: 'फोटो डेस्क',
    imageLicense: 'सम्पादकीय प्रयोग',
    isIllustrativeImage: true,
    gallery: [],
    tags: ['संसद', 'राष्ट्रपति'],
    seoTitle: 'संसद अधिवेशन',
    seoDescription: 'विवरण',
    status: 'published',
    verificationStatus: 'प्रमाणित',
    isBreaking: false,
    breakingPriority: 0,
    isFeatured: false,
    isNational: true,
    isInvestigative: false,
    isOpinion: false,
    views: 10,
    publishedAt: '2026-12-15T03:00:00Z',
    collectedAt: '2026-12-15T03:15:00Z',
    updatedAt: '2026-12-15T03:15:00Z',
    createdAt: '2026-12-15T03:15:00Z',
    ...overrides,
  };
}

test('Nepal geography includes all 77 districts mapped to valid provinces', () => {
  assert.equal(DISTRICTS.length, 77);
  assert.equal(getProvinceByDistrict('jumla')?.id, 'karnali');
  assert.equal(getProvinceByDistrict('dhankuta')?.id, 'koshi');
  assert.equal(getProvinceByDistrict('dhanusha')?.id, 'madhesh');
});

test('filterArticles supports Unicode Devanagari search and provincial filtering', () => {
  const list = [
    makeArticle({ id: 1, provinceId: 'bagmati', districtId: 'kathmandu', views: 50 }),
    makeArticle({
      id: 2,
      nepaliHeadline: 'म्याग्दीको बेनी बजार संरक्षण योजना अघि बढ्यो',
      provinceId: 'gandaki',
      districtId: 'myagdi',
      category: 'पूर्वाधार',
      isNational: false,
      views: 120,
    }),
    makeArticle({ id: 3, status: 'draft', nepaliHeadline: 'मस्यौदा समाचार' }),
  ];

  assert.equal(filterArticles(list, {}).length, 2);
  assert.equal(filterArticles(list, { query: 'बेनी' }).length, 1);
  assert.equal(filterArticles(list, { provinceId: 'gandaki' }).length, 1);
  assert.equal(filterArticles(list, { nationalOnly: true }).length, 1);
  assert.equal(filterArticles(list, { sortBy: 'popular' })[0].id, 2);
});

test('validateArticleInput rejects missing required fields and unsafe URLs', () => {
  const bad = validateArticleInput({
    nepaliHeadline: 'छोटो',
    summary: 'कम',
    originalUrl: 'javascript:alert(1)',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 3);

  const good = validateArticleInput({
    nepaliHeadline: 'पाँच संसदीय समितिको बैठक आज बस्दै',
    summary: 'संघीय संसदका अर्थसहित पाँच विषयगत समितिको बैठक सिंहदरबारमा बस्दैछ।',
    category: 'राजनीति',
    originalSource: 'Setopati',
    originalUrl: 'https://www.setopati.com/politics/404863',
  });
  assert.equal(good.valid, true);
});

test('sanitizeUrl and SSRF host guard reject unsafe inputs', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,hi'), '');
  assert.equal(sanitizeUrl('https://www.setopati.com/politics/404863'), 'https://www.setopati.com/politics/404863');
  assert.equal(isPrivateOrLocalHostname('127.0.0.1'), true);
  assert.equal(isPrivateOrLocalHostname('169.254.169.254'), true);
  assert.equal(isPrivateOrLocalHostname('www.onlinekhabar.com'), false);
});

test('RBAC workflow restricts reporters from publishing directly', () => {
  assert.equal(canTransitionStatus('REPORTER', 'draft', 'pending_review'), true);
  assert.equal(canTransitionStatus('REPORTER', 'pending_review', 'published'), false);
  assert.equal(canTransitionStatus('NEWS_EDITOR', 'pending_review', 'published'), true);
  assert.equal(canTransitionStatus('FACT_CHECKER', 'pending_review', 'fact_check'), true);
});

test('deduplicateFeedItems removes duplicate article URLs', () => {
  const existing = new Set(['https://www.onlinekhabar.com/1']);
  const deduped = deduplicateFeedItems(existing, [
    { originalUrl: 'https://www.onlinekhabar.com/1', originalTitle: 'Old' },
    { originalUrl: 'https://www.onlinekhabar.com/2', originalTitle: 'New' },
    { originalUrl: 'https://www.onlinekhabar.com/2', originalTitle: 'New Dup' },
  ]);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].originalTitle, 'New');
});
