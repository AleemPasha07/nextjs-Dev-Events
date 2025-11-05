import { Schema, model, models, type HydratedDocument, type Model, type Types, type SchemaTypeOptions } from 'mongoose';

// Domain types for Event
type ISODateString = string; // normalized as YYYY-MM-DD
	export interface IEvent {
  title: string;
  slug: string; // URL-friendly, unique
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: ISODateString; // normalized to ISO (YYYY-MM-DD)
  time: string; // normalized to HH:mm (24h)
  mode: string; // e.g., online | offline | hybrid
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type EventDocument = HydratedDocument<IEvent>;

// Helpers
const nonEmpty = (v: string): boolean => typeof v === 'string' && v.trim().length > 0;
const nonEmptyArrayOfStrings = (arr: unknown): arr is string[] =>
  Array.isArray(arr) && arr.length > 0 && arr.every((s) => typeof s === 'string' && nonEmpty(s));

// Generate URL-friendly slug from title; lowercase, alnum and hyphens only
function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// Normalize date to ISO YYYY-MM-DD and validate
function normalizeISODate(input: string): ISODateString {
  const s = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; // already ISO date
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) throw new Error('Invalid date value');
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// Normalize time to HH:mm (24h); accepts "h[:mm] am/pm" or "H:mm"
function normalizeTime(input: string): string {
  const s = String(input).trim().toLowerCase();
  const ampm = s.match(/^(\d{1,2})(?::?(\d{2}))?\s*(am|pm)$/i);
  if (ampm) {
    let h = parseInt(ampm[1], 10);
    const m = ampm[2] ? parseInt(ampm[2], 10) : 0;
    const mer = (ampm[3] || '').toLowerCase();
    if (h < 1 || h > 12 || m < 0 || m > 59) throw new Error('Invalid time value');
    if (mer === 'am') h = h % 12; // 12am -> 0
    else if (mer === 'pm') h = h % 12 + 12; // 12pm -> 12
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const m24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h = parseInt(m24[1], 10);
    const m = parseInt(m24[2], 10);
    if (h < 0 || h > 23 || m < 0 || m > 59) throw new Error('Invalid time value');
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  throw new Error('Invalid time format');
}

const eventStringReq = (field: string): SchemaTypeOptions<string> => ({
  type: String,
  required: [true, `${field} is required`],
  trim: true,
  validate: {
    validator: (v: string) => nonEmpty(v),
    message: `${field} cannot be empty`,
  },
});

// Use Schema typed as `any` to avoid deep mongoose generic instantiation issues
const EventSchema = new Schema<any>(
  {
    title: eventStringReq('title'),
    slug: {
      type: String,
      unique: true, // unique index for SEO-friendly URLs
      index: true,
      trim: true,
    },
    description: eventStringReq('description'),
    overview: eventStringReq('overview'),
    image: eventStringReq('image'),
    venue: eventStringReq('venue'),
    location: eventStringReq('location'),
    date: {
      type: String,
      required: [true, 'date is required'],
      trim: true,
      validate: {
        validator: (v: string) => {
          try {
            return nonEmpty(v) && !!normalizeISODate(v);
          } catch {
            return false;
          }
        },
        message: 'date must be a valid date',
      },
    },
    time: {
      type: String,
      required: [true, 'time is required'],
      trim: true,
      validate: {
        validator: (v: string) => {
          try {
            return nonEmpty(v) && !!normalizeTime(v);
          } catch {
            return false;
          }
        },
        message: 'time must be a valid time',
      },
    },
    mode: eventStringReq('mode'),
    audience: eventStringReq('audience'),
    agenda: {
      type: [String],
      required: [true, 'agenda is required'],
      validate: {
        validator: (arr: unknown) => nonEmptyArrayOfStrings(arr),
        message: 'agenda must be a non-empty array of strings',
      },
    },
    organizer: eventStringReq('organizer'),
    tags: {
      type: [String],
      required: [true, 'tags are required'],
      validate: {
        validator: (arr: unknown) => nonEmptyArrayOfStrings(arr),
        message: 'tags must be a non-empty array of strings',
      },
    },
  },
  {
    timestamps: true, // auto-generate createdAt/updatedAt
    versionKey: false,
  }
);

// Ensure unique index on slug at the collection level as well.
EventSchema.index({ slug: 1 }, { unique: true });

// Pre-save: generate slug from title only when title changes, and
// normalize date and time into consistent formats.
EventSchema.pre('save', function (next) {
  try {
    // `this` from mongoose has a complex type; cast via unknown to the document interface we expect
    const doc = this as unknown as EventDocument;

    if (doc.isModified('title') || !nonEmpty(doc.slug)) {
      doc.slug = slugifyTitle(doc.title);
    }

    if (doc.isModified('date')) {
      doc.date = normalizeISODate(doc.date);
    }

    if (doc.isModified('time')) {
      doc.time = normalizeTime(doc.time);
    }

    next();
  } catch (err) {
    next(err as Error);
  }
});

// Narrow the exported model to `Model<EventDocument>` by casting the created model.
export const Event: Model<EventDocument> =
  (models.Event as Model<EventDocument>) || (model('Event', EventSchema) as unknown as Model<EventDocument>);
