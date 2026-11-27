// One-off: relaunch house campaigns that were ALREADY exhausted before auto-relaunch went live.
// It only touches platform-funded campaigns created by an admin (no advertiser order) that have not been relaunched yet,
// and that went live and still have a video. Each gets ONE new campaign (same video, tier and budget), funded by the platform.
//
//   node scripts/relaunchExhausted.js        shows what it WOULD do (changes nothing)
//   node scripts/relaunchExhausted.js --go   does it
import mongoose from 'mongoose'
import { config } from '../src/config.js'
import { Campaign } from '../src/models/Campaign.js'
import { getSettings } from '../src/services/settings.js'

const go = process.argv.includes('--go')
await mongoose.connect(config.mongoUri)
const cfg = await getSettings()
const done = new Set((await Campaign.distinct('relaunchedFrom')).map(String))
const list = await Campaign.find({
  status: 'EXHAUSTED', fundingSource: 'PLATFORM', order: { $exists: false }, autoRelaunch: { $ne: false },
  liveAt: { $exists: true }, videoUrl: { $exists: true, $ne: null }, packageId: { $in: ['spark', 'boost', 'prime'] },
}).sort({ createdAt: 1 })

let made = 0
for (const c of list) {
  if (done.has(String(c._id))) continue
  const tier = cfg.packages.find((p) => p.id === c.packageId)
  const rate = tier ? tier.memberRewardKobo : c.advertiserRateKobo
  if (c.budgetKobo < rate) { console.log(`skip  ${c.name}: budget is smaller than one view`); continue }
  const cap = Math.floor(c.budgetKobo / rate)
  console.log(`${go ? 'make ' : 'would'} ${c.name} [${c.packageId}] budget ${c.budgetKobo / 100} naira, ${cap} views`)
  if (go) {
    await Campaign.create({
      name: c.name, sponsor: c.sponsor, title: c.title, videoPublicId: c.videoPublicId, videoUrl: c.videoUrl, durationSec: c.durationSec,
      packageId: c.packageId, rewardKobo: rate, advertiserRateKobo: rate, budgetKobo: c.budgetKobo, completionCap: cap,
      fundingSource: 'PLATFORM', prepaymentRef: 'PLATFORM-FUNDS', status: 'ACTIVE', liveAt: new Date(), createdBy: 'auto-relaunch', relaunchedFrom: c._id, autoRelaunch: true,
    })
  }
  made++
}
console.log(go ? `Created ${made} new campaigns.` : `${made} campaigns would be relaunched. Run again with --go to create them.`)
await mongoose.disconnect()
