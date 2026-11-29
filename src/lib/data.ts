import yaml from 'js-yaml';
import { z } from 'zod';

import siteRaw from '../data/site.yml?raw';
import cvRaw from '../data/cv.yml?raw';
import pubsRaw from '../data/publications.yml?raw';

/** 双语字段：zh / en 必须同时存在 */
const bi = z.object({ zh: z.string().min(1), en: z.string().min(1) });

/** 年份这类简单值：写成 2023 或 "2023" 都接受，统一转字符串 */
const yearish = z.union([z.string(), z.number()]).transform((value) => String(value));

/** 日期必须带引号：不加引号 YAML 会把 2024.10 解析成数字 2024.1，静默丢精度 */
const dateish = z.string({
  message: '日期必须写成带引号的字符串，例如 "2024.10"（不加引号会被解析成数字）',
});

const SiteSchema = z.object({
  name: bi,
  role: bi,
  affiliation: bi,
  tagline: bi,
  location: bi,
  photo: z.string(),
  email: z.object({ user: z.string().min(1), domain: z.string().min(1) }),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
});

const CVSchema = z.object({
  education: z.array(z.object({ period: z.string(), org: bi, field: bi, degree: bi })),
  experience: z.array(
    z.object({ period: z.string(), period_en: z.string(), org: bi, field: bi, role: bi }),
  ),
  honors: z.array(z.object({ year: yearish, text: bi })),
  talks: z.array(
    z.object({ date: dateish, title: bi, venue: bi, location: bi, kind: bi }),
  ),
});

const PubSchema = z.object({
  id: z.string().regex(/^A\d{2}$/, 'id 必须是 A + 两位数字，如 A17'),
  year: z.number().int().min(1990).max(2100),
  journal: z.string().min(1),
  journal_short: z.string().min(1),
  title: z.string().min(1),
  volume: z.string(),
  issue: z.string(),
  pages: z.string(),
  doi: z.string().min(1),
  authorship: z.enum(['cofirst', 'coauthor']),
  rank: z.number().int().min(1),
  zh_gloss: z.string().optional(),
  cover: z.boolean().optional(),
  note_zh: z.string().optional(),
  note_en: z.string().optional(),
});

export type Publication = z.infer<typeof PubSchema>;
export type Bi = z.infer<typeof bi>;

function load<T>(raw: string, schema: z.ZodType<T>, source: string): T {
  let doc: unknown;
  try {
    doc = yaml.load(raw);
  } catch (error) {
    throw new Error(`[${source}] YAML 语法错误：${(error as Error).message}`);
  }
  const result = schema.safeParse(doc);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `  · ${issue.path.join('.') || '(根节点)'}：${issue.message}`,
    );
    throw new Error(`[${source}] 字段校验未通过：\n${lines.join('\n')}`);
  }
  return result.data;
}

export const site = load(siteRaw, SiteSchema, 'site.yml');
export const cv = load(cvRaw, CVSchema, 'cv.yml');

const pubList = load(pubsRaw, z.array(PubSchema), 'publications.yml');

const ids = new Set<string>();
for (const pub of pubList) {
  if (ids.has(pub.id)) {
    throw new Error(`[publications.yml] id 重复：${pub.id}`);
  }
  ids.add(pub.id);
}

/** 按年份倒序；同年按 cofirst 在前、id 升序 */
export const publications: Publication[] = [...pubList].sort((a, b) => {
  if (b.year !== a.year) return b.year - a.year;
  if (a.authorship !== b.authorship) return a.authorship === 'cofirst' ? -1 : 1;
  return a.id.localeCompare(b.id);
});

/** 首页代表作：共同第一作者，最多 3 篇 */
export const featured = publications.filter((p) => p.authorship === 'cofirst').slice(0, 3);

export const stats = {
  total: publications.length,
  cofirst: publications.filter((p) => p.authorship === 'cofirst').length,
  covers: publications.filter((p) => p.cover).length,
};

export const emailBase64 = Buffer.from(
  `${site.email.user}@${site.email.domain}`,
  'utf8',
).toString('base64');
