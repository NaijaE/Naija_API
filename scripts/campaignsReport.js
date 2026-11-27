// Read-only: lists campaigns and why auto-relaunch would or would not apply. Changes nothing.
import mongoose from 'mongoose'
import { config } from '../src/config.js'
import { Campaign } from '../src/models/Campaign.js'

await mongoose.connect(config.mongoUri)
const list = await Campaign.find({}).sort({ createdAt: -1 }).limit(30).lean()
for (const c of list) {
  const why = []
  if (c.fundingSource !== 'PLATFORM') why.push('not platform-funded')
  if (c.order) why.push('has an order (package campaign)')
  if (c.autoRelaunch === false) why.push('autoRelaunch off')
  if (!c.videoUrl) why.push('no videoUrl')
  if (!c.liveAt) why.push('never went live')
  if (!['spark', 'boost', 'prime'].includes(c.packageId)) why.push('no tier: ' + c.packageId)
  console.log(`${c.name} | ${c.status} | ${c.fundingSource} | tier ${c.packageId} | done ${c.completions ?? '?'}/${c.completionCap} | spent ${(c.consumedKobo ?? 0) / 100}/${c.budgetKobo / 100} | ${c.createdBy} | ${why.length ? 'EXCLUDED: ' + why.join(', ') : 'eligible'}`)
}
await mongoose.disconnect()
