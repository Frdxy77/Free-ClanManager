const mongoose = require('mongoose');

const guildConfigSchema = new mongoose.Schema(
    {
        guildId: {
            type: String,
            required: true,
            unique: true,
            match: /^\d{17,19}$/, // Validates Discord guild ID format (17 to 19 digits)
        },
        categoryId: {
            type: String,
            default: null, // Category ID for text channels
        },
        categoryVoiceId: {
            type: String,
            default: null, // Category ID for voice channels
        },
        roles: {
            clanOfWeek: { type: String, default: null }, // Role for "Clan of the Week"
            leader: { type: String, default: null }, // Role for clan leaders
            coLeader: { type: String, default: null }, // Role for co-leaders
            manager: { type: String, default: null }, // Role for clan managers
        },
        prefix: {
            type: String,
            default: '+', // Default command prefix
        },
    },
    { timestamps: true } // Automatically adds createdAt and updatedAt fields
);

module.exports = mongoose.model('GuildConfig', guildConfigSchema);
