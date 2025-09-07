const { EmbedBuilder } = require('discord.js');
const Prime = require('../../models/prime-guilds');

module.exports = {
    name: 'remove-premium',
    description: 'Remove premium status from a guild by guild ID',
    async execute(message, args) {
        try {


            const botOwnerIds = ['589605504146472960', '356405535471566848', '291003030785228801']; // Add any additional bot owner IDs here

            if (!botOwnerIds.includes(message.author.id)) {
                return;
            }
            
            const guildId = args[0];
            if (!guildId) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・Please provide a guild ID.');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Find and delete the premium status for the provided guild ID
            const result = await Prime.findOneAndDelete({ guildId });

            if (!result) {
                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・No premium status found for the specified guild ID.');
                return message.reply({ embeds: [notFoundEmbed] });
            }

            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription(`<:success:1303889304015081492>・Successfully removed premium status from the guild with ID: ${guildId}`);
            message.reply({ embeds: [successEmbed] });

        } catch (error) {
            console.error('Error removing premium status:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('An error occurred while trying to remove the premium status. Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
