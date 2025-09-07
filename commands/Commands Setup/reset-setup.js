const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../../models/guild-config');
const LoggingConfig = require('../../models/logging-config'); // Import the LoggingConfig model

module.exports = {
    name: 'reset-setup',
    description: 'Reset the bot setup for this server',
    async execute(message) {
        // Check if the user has Administrator permissions
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67') // Red color for error
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - You need Administrator permissions to reset the setup!');

            return message.channel.send({ embeds: [errorEmbed] });
        }

        try {
            // Remove the guild and logging configurations for this server
            const [guildResult, loggingResult] = await Promise.all([
                GuildConfig.deleteOne({ guildId: message.guild.id }),
                LoggingConfig.deleteOne({ guildId: message.guild.id }),
            ]);

            // Check if configurations were found and deleted
            if (guildResult.deletedCount === 0 && loggingResult.deletedCount === 0) {
                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#571E67') // Red color for error
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - No setup found to reset for this server.');

                return message.channel.send({ embeds: [notFoundEmbed] });
            }

            // Confirmation embed for successful reset
            const embed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - The bot setup has been successfully reset for this server.');

            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error resetting bot setup:', error);
            message.reply('> - An error occurred while resetting the setup. Please try again later.');
        }
    }
};
