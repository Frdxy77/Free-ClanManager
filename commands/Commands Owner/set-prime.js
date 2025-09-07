const { EmbedBuilder } = require('discord.js');
const Prime = require('../../models/prime-guilds'); // Import the prime schema
const ms = require('ms'); // We'll use the ms library to convert duration strings into milliseconds

module.exports = {
    name: 'set-prime',
    description: 'Set premium status for a guild with a specific duration',
    async execute(message, args) {
        try {
            // Check if the message author has the necessary permissions (admin, etc.)
            const botOwnerIds = ['589605504146472960', '356405535471566848', '291003030785228801']; // Add any additional bot owner IDs here

            if (!botOwnerIds.includes(message.author.id)) {
                return;
            }

            // Get the guildId and duration
            const guildId = args[0]; // The first argument is the guild ID
            const duration = args[1]; // The second argument is the duration (1 month, 15d, 1y)

            if (!guildId || !duration) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・Please provide both the guild ID and the duration (e.g., 1 month, 15d, 1y).');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Convert the duration to milliseconds
            const durationInMs = ms(duration);
            if (!durationInMs) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・Invalid duration format. Use "1 month", "15d", or "1y".');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Calculate the expiration date
            const expirationDate = new Date(Date.now() + durationInMs);

            // Check if the guild is already premium
            let premiumGuild = await Prime.findOne({ guildId: guildId });

            if (!premiumGuild) {
                // If the guild is not in the database, create a new entry
                premiumGuild = new Prime({
                    guildId: guildId,
                    isPremium: true,
                    premiumExpiresAt: expirationDate
                });
            } else {
                // If the guild is already premium, update the expiration date
                premiumGuild.isPremium = true;
                premiumGuild.premiumExpiresAt = expirationDate;
            }

            // Save the updated or newly created guild entry
            await premiumGuild.save();

            // Create a confirmation embed
            const embed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription(`<:yes:1406887482984759386>・Server with ID \`${guildId}\` is now premium.`)

            // Send confirmation message
            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error setting premium status:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('・An error occurred while setting the premium status. Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
