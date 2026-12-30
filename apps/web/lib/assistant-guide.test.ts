import { describe, expect, it } from 'vitest';
import {
  applyAssistantGuideAction,
  createAssistantGuide,
  getGuideCourse,
  guideComparisonHref,
  guideEnquiryHref,
  guideGoals,
  guideNavigationHref,
  guideSeedFromSkill,
} from './assistant-guide';
import { buildGuideDraft } from './assistant-guide-copy';

const cbt = 'cbt-techniques-course';
const act = 'acceptance-commitment-therapy-act';
const eft = 'eft-training-course';
const schema = 'schema-therapy-course';
function enterMethods() {
  return applyAssistantGuideAction(createAssistantGuide(), {
    type: 'choose-goal',
    goal: 'clinical-methods',
  });
}

describe('reviewed interactive assistant guide', () => {
  it('only curates existing, distinct governed course outlines', () => {
    for (const slugs of Object.values(guideGoals)) {
      expect(slugs.length).toBeGreaterThanOrEqual(2);
      expect(new Set(slugs).size).toBe(slugs.length);
      expect(slugs.every((slug) => !!getGuideCourse(slug))).toBe(true);
    }
    expect(getGuideCourse('act-therapy-techniques-course')).toBeUndefined();
    expect(getGuideCourse(act)).toBeDefined();
    expect(guideNavigationHref('languages', 'fr')).toBe(
      '/fr/schools/languages',
    );
    expect(guideNavigationHref('professional', 'ar')).toBe(
      '/ar/schools/training',
    );
    expect(guideNavigationHref('https://attacker.invalid', 'en')).toBeNull();
  });

  it('fails closed on malformed actions, arbitrary URLs, hidden choices or extra fields', () => {
    const initial = createAssistantGuide();
    for (const input of [
      null,
      { type: 'send-envelope', body: 'private' },
      { type: 'choose-goal', goal: 'clinical-methods', send: true },
      { type: 'choose-goal', goal: 'https://attacker.invalid' },
      { type: 'toggle-course', slug: cbt },
      { type: 'prepare', target: { kind: 'course', slug: cbt } },
      { type: 'prepare', target: { kind: 'course', slug: '/contact' } },
      {
        type: 'prepare',
        target: { kind: 'consultation', message: 'personal text' },
      },
      { type: 'language', value: 'en' },
    ]) {
      expect(applyAssistantGuideAction(initial, input)).toBe(initial);
    }
    const courses = enterMethods();
    expect(
      applyAssistantGuideAction(courses, {
        type: 'toggle-course',
        slug: 'family-counselor-course',
      }),
    ).toBe(courses);
  });

  it('allows at most three distinct shortlisted outlines and only links after two', () => {
    let state = enterMethods();
    for (const slug of [cbt, act, eft, schema]) {
      state = applyAssistantGuideAction(state, { type: 'toggle-course', slug });
    }
    expect(state.shortlisted).toEqual([cbt, act, eft]);
    const href = guideComparisonHref(state, 'fr');
    const url = new URL(href!, 'https://example.test');
    expect(url.pathname).toBe('/fr/programmes/compare');
    expect(url.searchParams.getAll('programme')).toEqual([cbt, act, eft]);
    expect(url.hash).toBe('#comparison-results');

    state = applyAssistantGuideAction(state, {
      type: 'toggle-course',
      slug: act,
    });
    expect(state.shortlisted).toEqual([cbt, eft]);
    state = applyAssistantGuideAction(state, { type: 'back' });
    expect(state.screen).toBe('goals');
    expect(state.shortlisted).toEqual([cbt, eft]);
    state = applyAssistantGuideAction(state, {
      type: 'remove-course',
      slug: cbt,
    });
    expect(guideComparisonHref(state, 'fr')).toBeNull();
    expect(applyAssistantGuideAction(state, { type: 'reset' })).toEqual(
      createAssistantGuide(),
    );
  });

  it('maps only verified local skill data into supported guide actions', () => {
    const paths = [`/programmes/${cbt}`, `/programmes/${act}`];
    const seed = guideSeedFromSkill('local', 'compare-programmes', paths);
    expect(seed).toEqual({ kind: 'compare', slugs: [cbt, act] });
    expect(createAssistantGuide(seed).shortlisted).toEqual([cbt, act]);
    expect(
      guideSeedFromSkill('local', 'syllabus-guide', [`/programmes/${cbt}`]),
    ).toEqual({ kind: 'course', slugs: [cbt] });
    expect(
      createAssistantGuide(
        guideSeedFromSkill('local', 'syllabus-guide', [`/programmes/${cbt}`]),
      ).target,
    ).toEqual({ kind: 'course', slug: cbt });
    expect(
      guideSeedFromSkill('local', 'course-orientation', [`/programmes/${cbt}`]),
    ).toEqual({ kind: 'orientation', slugs: [cbt] });
    for (const [mode, skill, pages] of [
      ['provider', 'compare-programmes', paths],
      ['local', 'compare-programmes', [...paths, 'https://attacker.invalid']],
      ['local', 'compare-programmes', [paths[0], paths[0]]],
      ['local', 'compare-programmes', [paths[0]]],
      ['local', 'syllabus-guide', ['/programmes/../contact']],
      [
        'local',
        'syllabus-guide',
        ['/programmes/cbt-techniques-course?x=payload'],
      ],
      ['local', 'unknown', paths],
      ['local', 'course-orientation', ['/contact', '/programmes']],
    ] as const) {
      expect(guideSeedFromSkill(mode, skill, pages)).toBeNull();
    }
    expect(
      createAssistantGuide({ kind: 'course', slugs: ['/contact'] }),
    ).toEqual(createAssistantGuide());
  });

  it('generates a local programme draft from choices; the URL contains only the public slug', () => {
    let state = enterMethods();
    state = applyAssistantGuideAction(state, {
      type: 'prepare',
      target: { kind: 'course', slug: cbt },
    });
    state = applyAssistantGuideAction(state, { type: 'language', value: 'fr' });
    state = applyAssistantGuideAction(state, {
      type: 'format',
      value: 'online',
    });
    const malicious = applyAssistantGuideAction(state, {
      type: 'language',
      value: 'private@example.test',
    });
    expect(malicious).toBe(state);
    const draft = buildGuideDraft(state, 'en');
    expect(draft).toContain(getGuideCourse(cbt)?.title.en);
    expect(draft).toContain('Preferred language: French');
    expect(draft).toContain('Preferred format: Online');
    expect(draft).not.toContain('private@example.test');
    expect(draft).not.toMatch(/\b(?:DZD|EUR|fee|price)\b/i);
    const href = guideEnquiryHref(state.target, 'en');
    expect(href).toBe(
      '/en/contact?programme=cbt-techniques-course#contact-form',
    );
    expect(
      guideEnquiryHref(
        { kind: 'course', slug: 'https://attacker.invalid' },
        'ar',
      ),
    ).toBeNull();
    expect(
      guideEnquiryHref({ kind: 'course', slug: cbt, message: 'PII' }, 'ar'),
    ).toBeNull();
    state = applyAssistantGuideAction(state, { type: 'back' });
    expect(state.screen).toBe('courses');
    expect(buildGuideDraft(state, 'en')).toBeNull();
  });

  it('offers neutral consultation and general enquiry drafts without clinical questions or submission', () => {
    const state = applyAssistantGuideAction(createAssistantGuide(), {
      type: 'prepare',
      target: { kind: 'consultation' },
    });
    expect(buildGuideDraft(state, 'ar')).toContain('طلب استشارة');
    expect(buildGuideDraft(state, 'ar')).not.toContain('أعراض');
    expect(guideEnquiryHref(state.target, 'ar')).toBe(
      '/ar/consultations#consultation-enquiry',
    );
    expect(guideEnquiryHref({ kind: 'general' }, 'fr')).toBe(
      '/fr/contact#contact-form',
    );
  });
});
