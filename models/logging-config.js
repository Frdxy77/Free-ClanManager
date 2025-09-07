// models/logging-config.js
const mongoose = require('mongoose');

const loggingConfigSchema = new mongoose.Schema({
    guildId: { type: String, required: true, unique: true },
    logChannelId: { type: String, default: null },
}, { timestamps: true });

module.exports = mongoose.model('LoggingConfig', loggingConfigSchema);
