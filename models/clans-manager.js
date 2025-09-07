const mongoose = require('mongoose');

const clanManagerSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    clanId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    bio: { type: String, default: '' }, // New bio field for clan description
    leaders: { type: [String], default: [], validate: [leaderLimit, 'Leaders exceed limit of 3'] },
    coLeaders: { type: [String], default: [], validate: [coLeaderLimit, 'Co-leaders exceed limit of 6'] },
    members: { type: [String], default: [], validate: [memberLimit, 'Members exceed limit of 475'] },
    tags: {
        type: Map,
        of: String,
        default: new Map()
    },
    roleId: { type: String, required: true },
    avatar: { type: String, default: '' }, 
    banner: { type: String, default: '' },
    color: { type: String, default: '#571E67' },
    channels: {
        text: { type: String },
        voice: { type: String }
    },
    voiceStates: {
        type: Map,
        of: {
            userId: String,
            channelId: String,
            joinTime: { type: Date, default: Date.now }
        },
        default: new Map()
    },
    createdAt: { type: Date, default: Date.now }
});

// Validation functions
function leaderLimit(val) {
    return val.length <= 3;
}
function coLeaderLimit(val) {
    return val.length <= 6;
}
function memberLimit(val) {
    return val.length <= 475;
}

module.exports = mongoose.model('ClanManager', clanManagerSchema);
