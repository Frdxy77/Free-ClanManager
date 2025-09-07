const { EmbedBuilder, ChannelType } = require('discord.js');
const LoggingConfig = require('../../models/logging-config');

module.exports = {
    name: 'setclans-logs',
    description: 'Set up a logging channel for the server.',
    async execute(message, args) {
        try {
            // Check if used in a server
            if (!message.guild) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('> - This command can only be used in a server.');
                return message.channel.send({ embeds: [errorEmbed] });
            }

            const input = args[0];
            if (!input) {
                const mentionEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('> - Please mention a channel or provide a valid channel ID.');
                return message.channel.send({ embeds: [mentionEmbed] });
            }

            let logChannel = message.mentions.channels.first() || message.guild.channels.cache.get(input);
            if (!logChannel || logChannel.type !== ChannelType.GuildText) {
                const invalidEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('> - Please provide a valid text channel.');
                return message.channel.send({ embeds: [invalidEmbed] });
            }

            // Save to database
            await LoggingConfig.findOneAndUpdate(
                { guildId: message.guild.id },
                { logChannelId: logChannel.id },
                { new: true, upsert: true }
            );

            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription(`> - Logging has been set up in ${logChannel}.`);
            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error(error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('・An error occurred while setting up the logging channel.');
            message.reply({ embeds: [errorEmbed] });
        }
    },
};
