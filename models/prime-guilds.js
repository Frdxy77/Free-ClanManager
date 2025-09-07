const mongoose = require('mongoose');

const primeSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true,
        unique: true
    },
    isPremium: {
        type: Boolean,
        default: false
    },
    premiumExpiresAt: {
        type: Date,
        required: false // This will be set when premium is active
    }
});

module.exports = mongoose.model('Prime', primeSchema);
