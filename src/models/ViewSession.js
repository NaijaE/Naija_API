import mongoose from 'mongoose'
const { Schema } = mongoose

const viewSessionSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  campaign: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true },
  status: { type: String, enum: ['STARTED', 'COMPLETED', 'EXPIRED'], default: 'STARTED' },
  startedAt: { type: Date, default: Date.now },
  completedAt: Date,
  lagosDay: String,
  completedDay: String,
  rewardKobo: Number,
  oneShot: Boolean, // always true: the once-per-day rule below applies to every validated view
}, { timestamps: true })

// One validated view per member per campaign PER DAY (Lagos), and only one video in progress at a time.
// The daily limit (3 videos a day) is enforced separately by the DailyCounter.
viewSessionSchema.index({ user: 1, campaign: 1, completedDay: 1 }, { name: 'oneViewPerCampaignPerDay', unique: true, partialFilterExpression: { status: 'COMPLETED', oneShot: true } })
viewSessionSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { status: 'STARTED' } })
viewSessionSchema.index({ lagosDay: 1 })
viewSessionSchema.index({ completedDay: 1 })

export const ViewSession = mongoose.model('ViewSession', viewSessionSchema)
