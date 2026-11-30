import dns from "node:dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);
import mongoose from 'mongoose'
import { config } from './config.js'

export async function connectDb() {
  mongoose.set('strictQuery', true)
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 15000 })
  console.log('MongoDB connected')
  // The one-view-per-campaign rule lives in the 'oneShotPerCampaign' index (created from the model); drop the older, unnamed one. Safe to run on every start.
  try { await mongoose.connection.collection('viewsessions').dropIndex('user_1_campaign_1') } catch { /* already gone */ }
  // Sign-up no longer asks for verification codes: mark existing active members as verified so nobody is stuck on the old verify screen.
  try { await mongoose.connection.collection('users').updateMany({ status: 'ACTIVE', $or: [{ emailVerified: { $ne: true } }, { phoneVerified: { $ne: true } }] }, { $set: { emailVerified: true, phoneVerified: true } }) } catch { /* best effort */ }
  // The rule is now once per campaign per DAY: drop the lifetime version so members can watch the same video again tomorrow.
  try { await mongoose.connection.collection('viewsessions').dropIndex('oneShotPerCampaign') } catch { /* already gone */ }
}
