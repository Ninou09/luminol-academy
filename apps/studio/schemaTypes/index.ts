import { defineField, defineType, type SchemaTypeDefinition } from 'sanity';

const schoolOptions = [
  { title: 'Psychology', value: 'psychology' },
  { title: 'Languages', value: 'languages' },
  { title: 'Professional Training', value: 'training' },
] as const;

const languageOptions = [
  { title: 'Arabic', value: 'ar' },
  { title: 'French', value: 'fr' },
  { title: 'English', value: 'en' },
] as const;

const programme = defineType({
  name: 'programme',
  title: 'Programme',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required().min(3).max(120),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'school',
      title: 'School',
      type: 'string',
      options: { list: [...schoolOptions], layout: 'radio' },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'durationHours',
      title: 'Confirmed duration (hours)',
      description:
        'Set only when the total teaching hours are approved for publication.',
      type: 'number',
      validation: (rule) => rule.positive().max(10000),
    }),
    defineField({
      name: 'confirmedStartDate',
      title: 'Confirmed next cohort date',
      description:
        'Publish an approved start date for the next cohort. Clear this value if the date is withdrawn.',
      type: 'date',
    }),
    defineField({
      name: 'summary',
      title: 'Summary',
      description: 'A concise public description used on programme cards.',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.required().min(20).max(320),
    }),
    defineField({
      name: 'localizedCopy',
      title: 'Public translations',
      description:
        'Optional reviewed French and English translations for public cards and programme metadata. Arabic remains the canonical source in Title and Summary.',
      type: 'object',
      fields: [
        defineField({
          name: 'fr',
          title: 'French',
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'French title',
              type: 'string',
              validation: (rule) => rule.required().min(3).max(120),
            }),
            defineField({
              name: 'summary',
              title: 'French summary',
              type: 'text',
              rows: 4,
              validation: (rule) => rule.required().min(20).max(320),
            }),
            defineField({
              name: 'body',
              title: 'French programme details',
              type: 'array',
              of: [{ type: 'block' }],
            }),
            defineField({
              name: 'outcomes',
              title: 'French learning outcomes',
              type: 'array',
              of: [{ type: 'string' }],
              validation: (rule) => rule.max(12),
            }),
            defineField({
              name: 'audience',
              title: 'French intended audience',
              type: 'array',
              of: [{ type: 'string' }],
              validation: (rule) => rule.max(12),
            }),
          ],
        }),
        defineField({
          name: 'en',
          title: 'English',
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'English title',
              type: 'string',
              validation: (rule) => rule.required().min(3).max(120),
            }),
            defineField({
              name: 'summary',
              title: 'English summary',
              type: 'text',
              rows: 4,
              validation: (rule) => rule.required().min(20).max(320),
            }),
            defineField({
              name: 'body',
              title: 'English programme details',
              type: 'array',
              of: [{ type: 'block' }],
            }),
            defineField({
              name: 'outcomes',
              title: 'English learning outcomes',
              type: 'array',
              of: [{ type: 'string' }],
              validation: (rule) => rule.max(12),
            }),
            defineField({
              name: 'audience',
              title: 'English intended audience',
              type: 'array',
              of: [{ type: 'string' }],
              validation: (rule) => rule.max(12),
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'body',
      title: 'Programme details',
      type: 'array',
      of: [{ type: 'block' }],
    }),
    defineField({
      name: 'outcomes',
      title: 'Learning outcomes',
      type: 'array',
      of: [{ type: 'string' }],
      validation: (rule) => rule.max(12),
    }),
    defineField({
      name: 'audience',
      title: 'Intended audience',
      type: 'array',
      of: [{ type: 'string' }],
      validation: (rule) => rule.max(12),
    }),
    defineField({
      name: 'courseGuide',
      title: 'Before enrolment',
      type: 'object',
      description:
        'Use approved public details only. Leave unconfirmed fields empty.',
      fields: ['ar', 'fr', 'en'].map((code) =>
        defineField({
          name: code,
          title: code.toUpperCase(),
          type: 'object',
          fields: [
            defineField({
              name: 'instructor',
              title: 'Instructor and role',
              type: 'string',
              validation: (r) => r.max(180),
            }),
            defineField({
              name: 'requirements',
              title: 'Entry requirements',
              type: 'text',
              validation: (r) => r.max(600),
            }),
            defineField({
              name: 'exercise',
              title: 'Try a sample activity',
              type: 'text',
              validation: (r) => r.max(600),
            }),
          ],
        }),
      ),
    }),
    defineField({
      name: 'delivery',
      title: 'Delivery format',
      type: 'string',
      options: {
        list: [
          { title: 'In person', value: 'In person' },
          { title: 'Online', value: 'Online' },
          { title: 'Hybrid', value: 'Hybrid' },
          { title: 'Flexible', value: 'Flexible' },
        ],
      },
    }),
    defineField({
      name: 'languages',
      title: 'Languages of delivery',
      description:
        'Select each language in which this programme can currently be delivered. Used by public discovery filters.',
      type: 'array',
      of: [{ type: 'string' }],
      options: { list: [...languageOptions], layout: 'grid' },
      validation: (rule) => rule.unique().max(3),
    }),
    defineField({
      name: 'image',
      title: 'Purposeful programme image',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          validation: (rule) =>
            rule
              .required()
              .max(180)
              .custom((value) =>
                typeof value === 'string' && value.trim().length >= 3
                  ? true
                  : 'Alternative text must contain at least 3 non-whitespace characters.',
              ),
        }),
        defineField({
          name: 'publicationApproved',
          title: 'Image publication approved',
          description:
            'Enable only after permission/rights, alternative text and crop/hotspot have been reviewed for public use.',
          type: 'boolean',
          initialValue: false,
          validation: (rule) => rule.required(),
        }),
      ],
    }),
    defineField({
      name: 'featured',
      title: 'Featured programme',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'active',
      title: 'Visible on the public website',
      type: 'boolean',
      initialValue: false,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'publicUntil',
      title: 'Public listing ends at',
      description:
        'Optional. At this time the programme leaves the public catalogue and website assistant. Use a new date when reopening a cohort.',
      type: 'datetime',
    }),
    defineField({
      name: 'order',
      title: 'Display order',
      type: 'number',
      initialValue: 100,
      validation: (rule) => rule.integer().min(0).max(10_000),
    }),
  ],
  orderings: [
    {
      title: 'School and display order',
      name: 'schoolOrder',
      by: [
        { field: 'school', direction: 'asc' },
        { field: 'order', direction: 'asc' },
      ],
    },
  ],
  preview: {
    select: {
      title: 'title',
      school: 'school',
      active: 'active',
      media: 'image',
    },
    prepare({ title, school, active, media }) {
      return {
        title,
        subtitle: `${school ?? 'No school'} · ${active ? 'Public' : 'Draft'}`,
        media,
      };
    },
  },
});

const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site Settings',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Public site title',
      type: 'string',
      initialValue: 'Luminol Academy',
      validation: (rule) => rule.required().max(100),
    }),
    defineField({
      name: 'mission',
      title: 'Mission',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.max(600),
    }),
    defineField({
      name: 'vision',
      title: 'Vision',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.max(600),
    }),
    defineField({
      name: 'enquiryResponse',
      title: 'Enquiry response guidance',
      description: 'Internal guidance for the team handling new enquiries.',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.max(1_000),
    }),
  ],
});

const teamMember = defineType({
  name: 'teamMember',
  title: 'Team Member',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      validation: (rule) => rule.required().max(120),
    }),
    defineField({
      name: 'role',
      title: 'Role',
      type: 'string',
      validation: (rule) => rule.required().max(120),
    }),
    defineField({
      name: 'school',
      title: 'School',
      type: 'string',
      options: { list: [...schoolOptions] },
    }),
    defineField({
      name: 'bio',
      title: 'Biography',
      type: 'text',
      rows: 6,
      validation: (rule) => rule.max(1_200),
    }),
    defineField({
      name: 'portrait',
      title: 'Approved portrait',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          validation: (rule) => rule.required().max(180),
        }),
      ],
    }),
    defineField({
      name: 'active',
      title: 'Visible on the public website',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'order',
      title: 'Display order',
      type: 'number',
      initialValue: 100,
      validation: (rule) => rule.integer().min(0).max(10_000),
    }),
  ],
  preview: {
    select: { title: 'name', subtitle: 'role', media: 'portrait' },
  },
});

const testimonial = defineType({
  name: 'testimonial',
  title: 'Testimonial',
  type: 'document',
  fields: [
    defineField({
      name: 'quote',
      title: 'Approved quote',
      type: 'text',
      rows: 5,
      validation: (rule) => rule.required().min(20).max(600),
    }),
    defineField({
      name: 'personName',
      title: 'Public name or approved attribution',
      type: 'string',
      validation: (rule) => rule.required().max(100),
    }),
    defineField({
      name: 'context',
      title: 'Context',
      description: 'For example: English learner or Leadership participant.',
      type: 'string',
      validation: (rule) => rule.max(140),
    }),
    defineField({
      name: 'school',
      title: 'School',
      type: 'string',
      options: { list: [...schoolOptions] },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'consentConfirmed',
      title: 'Publication consent confirmed',
      description:
        'Only enable this after written permission to publish the quote and attribution.',
      type: 'boolean',
      initialValue: false,
      validation: (rule) =>
        rule
          .required()
          .custom((value) =>
            value === true
              ? true
              : 'Written publication consent must be confirmed.',
          ),
    }),
    defineField({
      name: 'active',
      title: 'Visible on the public website',
      type: 'boolean',
      initialValue: false,
    }),
  ],
});

const academyEvent = defineType({
  name: 'academyEvent',
  title: 'Public event',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Event title',
      type: 'object',
      validation: (rule) => rule.required(),
      fields: languageOptions.map(({ title, value }) =>
        defineField({
          name: value,
          title,
          type: 'string',
          validation: (rule) => rule.required().min(3).max(160),
        }),
      ),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: { source: 'title.en', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'date',
      title: 'Scheduled date in Algeria',
      type: 'date',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'startsAt',
      title: 'Confirmed start time',
      type: 'datetime',
    }),
    defineField({
      name: 'scheduleStatus',
      title: 'Schedule status',
      type: 'string',
      initialValue: 'scheduled',
      options: {
        list: [
          { title: 'Scheduled', value: 'scheduled' },
          { title: 'Cancelled', value: 'cancelled' },
          { title: 'Postponed', value: 'postponed' },
        ],
      },
    }),
    defineField({
      name: 'billing',
      title: 'Participation fee status',
      description: 'Leave blank if payment is not confirmed.',
      type: 'string',
      options: {
        list: [
          { title: 'Paid', value: 'paid' },
          { title: 'Free', value: 'free' },
        ],
      },
    }),
    defineField({
      name: 'registerHref',
      title: 'Registration link',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['https'] }),
    }),
    defineField({
      name: 'endsAt',
      title: 'End time',
      description:
        'Optional. Without an end time, the event moves to the archive after its scheduled date in Algeria.',
      type: 'datetime',
    }),
    defineField({
      name: 'venue',
      type: 'string',
      options: {
        list: [
          { title: 'Blida', value: 'blida' },
          { title: 'Online · Zoom', value: 'zoom' },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'active',
      title: 'Visible on the public website',
      type: 'boolean',
      initialValue: false,
    }),
  ],
  preview: { select: { title: 'title.en', subtitle: 'date' } },
});

export const schemaTypes: SchemaTypeDefinition[] = [
  programme,
  academyEvent,
  siteSettings,
  teamMember,
  testimonial,
];
