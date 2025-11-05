import { Schema, model, models, type HydratedDocument, type Model, Types } from 'mongoose';
import { Event } from './event.model';

export interface IBooking {
  eventId: Types.ObjectId;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingDocument = HydratedDocument<IBooking>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BookingSchema = new Schema<BookingDocument>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'eventId is required'],
      index: true, // faster lookups by event
    },
    email: {
      type: String,
      required: [true, 'email is required'],
      trim: true,
      lowercase: true,
      validate: {
        validator: (v: string) => EMAIL_REGEX.test(v),
        message: 'email must be a valid email address',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Additional index to ensure performance on event queries
BookingSchema.index({ eventId: 1 });

// Pre-save: ensure referenced Event exists, and email is valid (redundant safety)
BookingSchema.pre('save', async function (next) {
  try {
    const doc = this as BookingDocument;

    if (!EMAIL_REGEX.test(doc.email)) {
      return next(new Error('Invalid email address'));
    }

    if (doc.isNew || doc.isModified('eventId')) {
      const exists = await Event.exists({ _id: doc.eventId });
      if (!exists) return next(new Error('Referenced event does not exist'));
    }

    next();
  } catch (err) {
    next(err as Error);
  }
});

export const Booking: Model<BookingDocument> =
  (models.Booking as Model<BookingDocument>) || model<BookingDocument>('Booking', BookingSchema);
