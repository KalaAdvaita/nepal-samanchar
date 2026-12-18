import type { DatabaseSync } from 'node:sqlite';
import type { WeatherCity } from '../types/news.ts';
import { deduplicateFeedItems, isPrivateOrLocalHostname, sanitizeUrl } from '../utils/editorial.ts';
import { mapRssSourceRow } from './db.ts';

interface ParsedRssItem {
  originalTitle: string;
  originalUrl: string;
  pubDate: string;
  snippet: string;
  author: string;
  suggestedCategory: string;
  suggestedProvinceId: string;
}

function decodeEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#8217;|&#x2019;/g, '’')
    .replace(/&#8216;|&#x2018;/g, '‘')
    .replace(/&#8220;|&#x201C;/g, '“')
    .replace(/&#8221;|&#x201D;/g, '”')
    .replace(/&#8211;/g, '–')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .trim();
}

function inferCategoryAndProvince(
  title: string,
  snippet: string,
  defaultCategory: string,
  defaultProvinceId: string
): { category: string; provinceId: string } {
  const text = `${title} ${snippet}`.toLowerCase();
  let category = defaultCategory;
  if (/क्रिकेट|फुटबल|खेलकुद|भलिबल|गोल्डकप|राष्ट्रिय खेल/.test(text)) category = 'खेलकुद';
  else if (/नेप्से|राष्ट्र बैंक|बजेट|व्यापार|आयात|कर|अर्थ|रुपैयाँ|उद्योग/.test(text)) category = 'अर्थतन्त्र';
  else if (/स्वास्थ्य|अस्पताल|चिकित्सा|औषधि|डा\.|रोग/.test(text)) category = 'स्वास्थ्य';
  else if (/विश्वविद्यालय|विद्यालय|शिक्षा|एमबीबीएस|परीक्षा/.test(text)) category = 'शिक्षा';
  else if (/किसान|कृषि|स्याउ|सुन्तला|धान|मल|गाई/.test(text)) category = 'कृषि';
  else if (/संसद|राष्ट्रपति|प्रधानमन्त्री|मन्त्रिपरिषद्|निर्वाचन|अध्यादेश|एमाले|कांग्रेस|राप्रपा/.test(text)) category = 'राजनीति';
  else if (/विद्युत्|जलविद्युत्|सडक|तटबन्ध|पुल|आयोजना|प्रसारण/.test(text)) category = 'पूर्वाधार';
  else if (/चलचित्र|सिनेमा|महोत्सव|जात्रा|साहित्य|संगीत/.test(text)) category = 'मनोरञ्जन तथा संस्कृति';

  let provinceId = defaultProvinceId;
  if (/कोशी|विराटनगर|धरान|इटहरी|इनरुवा|सुनसरी|मोरङ|झापा|इलाम|धनकुटा|ताप्लेजुङ|संखुवासभा|सोलुखुम्बु/.test(text)) {
    provinceId = 'koshi';
  } else if (/मधेश|जनकपुर|वीरगञ्ज|पर्सा|बारा|रौतहट|सर्लाही|महोत्तरी|धनुषा|सिरहा|सप्तरी/.test(text)) {
    provinceId = 'madhesh';
  } else if (/गण्डकी|पोखरा|कास्की|तनहुँ|म्याग्दी|गोरखा|लमजुङ|मुस्ताङ|मनाङ|बागलुङ|पर्वत|स्याङ्जा/.test(text)) {
    provinceId = 'gandaki';
  } else if (/लुम्बिनी|बुटवल|भैरहवा|रूपन्देही|दाङ|बाँके|नेपालगञ्ज|बर्दिया|पाल्पा|गुल्मी|रोल्पा|कपिलवस्तु/.test(text)) {
    provinceId = 'lumbini';
  } else if (/कर्णाली|सुर्खेत|वीरेन्द्रनगर|जुम्ला|हुम्ला|डोल्पा|मुगु|कालीकोट|जाजरकोट|दैलेख|सल्यान/.test(text)) {
    provinceId = 'karnali';
  } else if (/सुदूरपश्चिम|धनगढी|कैलाली|कञ्चनपुर|डडेल्धुरा|बैतडी|दार्चुला|बाजुरा|बझाङ|अछाम|डोटी/.test(text)) {
    provinceId = 'sudurpashchim';
  } else if (/रसुवा|चितवन|भरतपुर|हेटौँडा|मकवानपुर|ललितपुर|भक्तपुर|काठमाडौँ|सिन्धुपाल्चोक|काभ्रे|धादिङ/.test(text)) {
    provinceId = 'bagmati';
  }
  return { category, provinceId };
}

export async function refreshRssFeeds(db: DatabaseSync): Promise<{
  fetchedSources: number;
  addedItems: number;
  errors: string[];
}> {
  const sourcesRows = db.prepare('SELECT * FROM rss_sources WHERE active = 1').all() as Record<string, unknown>[];
  const sources = sourcesRows.map(mapRssSourceRow);

  const existingUrls = new Set<string>();
  const artUrls = db.prepare("SELECT original_url FROM articles WHERE original_url != ''").all() as {
    original_url: string;
  }[];
  for (const r of artUrls) existingUrls.add(r.original_url.toLowerCase());
  const inboxUrls = db.prepare('SELECT original_url FROM rss_inbox').all() as { original_url: string }[];
  for (const r of inboxUrls) existingUrls.add(r.original_url.toLowerCase());

  let fetchedSources = 0;
  let addedItems = 0;
  const errors: string[] = [];
  const now = new Date().toISOString();

  const insertInbox = db.prepare(`
    INSERT OR IGNORE INTO rss_inbox (
      source_name, original_title, original_url, pub_date, snippet, author,
      suggested_category, suggested_province_id, status, fetched_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
  `);

  for (const src of sources) {
    try {
      const safeFeed = sanitizeUrl(src.feedUrl);
      if (!safeFeed) continue;
      const parsedFeedUrl = new URL(safeFeed);
      if (isPrivateOrLocalHostname(parsedFeedUrl.hostname)) continue;

      const resp = await fetch(safeFeed, {
        headers: { 'User-Agent': 'NepalNewsReader/1.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) {
        errors.push(`${src.name}: HTTP ${resp.status}`);
        continue;
      }
      const xml = await resp.text();
      fetchedSources += 1;

      const matches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 12);
      const parsed: ParsedRssItem[] = [];

      for (const m of matches) {
        const block = m[1];
        const rawTitle = (block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
        const rawLink = (block.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '';
        const rawPubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || now;
        const rawCreator = (block.match(/<dc:creator>([\s\S]*?)<\/dc:creator>/) || [])[1] || src.name;
        const rawDesc = (block.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || '';

        const title = decodeEntities(rawTitle).replace(/<[^>]+>/g, '').trim();
        const link = sanitizeUrl(decodeEntities(rawLink));
        const snippet = decodeEntities(rawDesc)
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 280);
        const author = decodeEntities(rawCreator).replace(/<[^>]+>/g, '').trim();

        if (!title || !link) continue;
        const inferred = inferCategoryAndProvince(title, snippet, src.defaultCategory, src.defaultProvinceId);
        const parsedDate = Date.parse(rawPubDate);
        const isoPubDate = Number.isNaN(parsedDate) ? now : new Date(parsedDate).toISOString();

        parsed.push({
          originalTitle: title,
          originalUrl: link,
          pubDate: isoPubDate,
          snippet,
          author,
          suggestedCategory: inferred.category,
          suggestedProvinceId: inferred.provinceId,
        });
      }

      const unique = deduplicateFeedItems(existingUrls, parsed);
      for (const item of unique) {
        existingUrls.add(item.originalUrl.toLowerCase());
        const res = insertInbox.run(
          src.name,
          item.originalTitle,
          item.originalUrl,
          item.pubDate,
          item.snippet,
          item.author,
          item.suggestedCategory,
          item.suggestedProvinceId,
          now
        );
        if (res.changes > 0) addedItems += 1;
      }

      db.prepare('UPDATE rss_sources SET last_fetched_at = ? WHERE id = ?').run(now, src.id);
    } catch (err) {
      errors.push(`${src.name}: ${err instanceof Error ? err.message : 'Fetch error'}`);
    }
  }

  return { fetchedSources, addedItems, errors };
}

let weatherCache: { fetchedAt: number; cities: WeatherCity[] } | null = null;

const NEPAL_WEATHER_CITIES = [
  { city: 'Kathmandu', cityNp: 'काठमाडौँ', lat: 27.7172, lon: 85.324 },
  { city: 'Pokhara', cityNp: 'पोखरा', lat: 28.2096, lon: 83.9856 },
  { city: 'Biratnagar', cityNp: 'विराटनगर', lat: 26.4525, lon: 87.2718 },
  { city: 'Janakpur', cityNp: 'जनकपुरधाम', lat: 26.7288, lon: 85.9263 },
  { city: 'Surkhet', cityNp: 'सुर्खेत', lat: 28.6, lon: 81.6333 },
  { city: 'Dhangadhi', cityNp: 'धनगढी', lat: 28.6833, lon: 80.6 },
];

function weatherCodeToNepali(code: number): string {
  if (code === 0) return 'सफा मौसम';
  if (code <= 3) return 'आंशिक बदली';
  if (code === 45 || code === 48) return 'हुस्सु / कुहिरो';
  if (code >= 51 && code <= 67) return 'हल्का वर्षा';
  if (code >= 71 && code <= 77) return 'हिमपात';
  if (code >= 80) return 'वर्षा';
  return 'सामान्य';
}

export async function getNepalWeather(): Promise<WeatherCity[]> {
  if (weatherCache && Date.now() - weatherCache.fetchedAt < 30 * 60 * 1000) {
    return weatherCache.cities;
  }

  try {
    const lats = NEPAL_WEATHER_CITIES.map((c) => c.lat).join(',');
    const lons = NEPAL_WEATHER_CITIES.map((c) => c.lon).join(',');
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code&timezone=Asia%2FKathmandu`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{ current?: { temperature_2m?: number; weather_code?: number } }>;
    const list = Array.isArray(data) ? data : [data];
    const cities: WeatherCity[] = NEPAL_WEATHER_CITIES.map((meta, idx) => {
      const current = list[idx]?.current;
      return {
        city: meta.city,
        cityNp: meta.cityNp,
        temperatureC: Math.round((current?.temperature_2m ?? 0) * 10) / 10,
        conditionNp: weatherCodeToNepali(current?.weather_code ?? 0),
      };
    });
    weatherCache = { fetchedAt: Date.now(), cities };
    return cities;
  } catch {
    return weatherCache?.cities ?? [];
  }
}
