const mongoose = require('mongoose');

const voiceActivitySchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  userId: { type: String, required: true },
  totalSeconds: { type: Number, default: 0 },
  voiceStartTime: { type: Number, default: null }
});

// Create a compound index for efficient lookups
voiceActivitySchema.index({ guildId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('VoiceActivity', voiceActivitySchema);