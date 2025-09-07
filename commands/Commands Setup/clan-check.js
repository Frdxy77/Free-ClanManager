const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../../models/guild-config');
const LoggingConfig = require('../../models/logging-config'); // Import the LoggingConfig model

module.exports = {
    name: 'clan-check',
    description: 'Displays the current clans setup configuration for the server.',
    async execute(message) {
        // Check admin permissions
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const noPermissionEmbed = new EmbedBuilder()
                .setColor('#FF0000') // Red color for error
                .setAuthor({
                    name: message.author.tag,
                    iconURL: message.author.displayAvatarURL({ dynamic: true }),
                    url: 'https://discord.gg/CCPdkGnUDm',
                })
                .setDescription(
                    '> - You need **Administrator** permissions to use this command!'
                );
            return message.channel.send({ embeds: [noPermissionEmbed] });
        }

        try {
            // Find the configuration for the current guild
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setupEmbed = new EmbedBuilder()
                    .setColor('#571E67') // Gold color for missing setup
                    .setAuthor({
                        name: message.author.tag,
                        iconURL: message.author.displayAvatarURL({ dynamic: true }),
                        url: 'https://discord.gg/CCPdkGnUDm',
                    })
                    .setDescription(
                        '> - The clan system has not been set up yet.'
                    );
                return message.channel.send({ embeds: [setupEmbed] });
            }

            // Fetching roles and categories from guild cache
            const category = config.categoryId
                ? message.guild.channels.cache.get(config.categoryId)
                : null;
            const categoryVoice = config.categoryVoiceId
                ? message.guild.channels.cache.get(config.categoryVoiceId)
                : null;
            const clanOfWeekRole = config.roles.clanOfWeek
                ? message.guild.roles.cache.get(config.roles.clanOfWeek)
                : null;
            const leaderRole = config.roles.leader
                ? message.guild.roles.cache.get(config.roles.leader)
                : null;
            const coLeaderRole = config.roles.coLeader
                ? message.guild.roles.cache.get(config.roles.coLeader)
                : null;
            const managerRole = config.roles.manager
                ? message.guild.roles.cache.get(config.roles.manager)
                : null;

            // Fetching channel logs configuration
            const loggingConfig = await LoggingConfig.findOne({ guildId: message.guild.id });
            const logChannelId = loggingConfig ? loggingConfig.logChannelId : null;
            const logChannel = logChannelId
                ? message.guild.channels.cache.get(logChannelId)
                : null;

            // Fallback for prefix
            const prefix = config.prefix || '!';
            const defaultImageUrl = 'https://cdn.discordapp.com/avatars/1294631533474480139/790d7503db9458f8b52a92485d3b8b39.webp';

            // Building embed with guild name in the title
            const embed = new EmbedBuilder()
                .setColor('#00FF00') // Green color for success
                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 })|| defaultImageUrl)
                .setAuthor({
                    name: `${message.guild.name} Clans System Configuration`,
                    iconURL: message.guild.iconURL({ dynamic: true, size: 256 })|| defaultImageUrl,
                    url: 'https://discord.gg/CCPdkGnUDm',
                })
                .addFields(
                    { name: '> Prefix', value: `\`${prefix}\``, inline: true },
                    { name: '> Chat Category ID', value: category ? `<#${category.id}>` : 'Not Set', inline: true },
                    { name: '> Voice Category ID', value: categoryVoice ? `<#${categoryVoice.id}>` : 'Not Set', inline: true },
                    { name: '> Clan of the Week Role', value: clanOfWeekRole ? `<@&${clanOfWeekRole.id}>` : 'Not Set', inline: true },
                    { name: '> Leader Role', value: leaderRole ? `<@&${leaderRole.id}>` : 'Not Set', inline: true },
                    { name: '> Co-Leader Role', value: coLeaderRole ? `<@&${coLeaderRole.id}>` : 'Not Set', inline: true },
                    { name: '> Manager Role', value: managerRole ? `<@&${managerRole.id}>` : 'Not Set', inline: true },
                    { name: '> Log Channel', value: logChannel ? `<#${logChannel.id}>` : 'Not Set', inline: true }
                )
                .setFooter({
                    text: `Guild ID: ${message.guild.id}`,
                    iconURL: message.guild.iconURL({ dynamic: true, size: 256 })|| defaultImageUrl,
                })
                .setTimestamp();

            message.reply({ embeds: [embed] });
        } catch (error) {
            console.error(
                `Error in clan-check command for guild ${message.guild.id} by user ${message.author.id}:`,
                error
            );
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000') // Red color for error
                .setDescription(
                    '- An error occurred while retrieving the setup configuration. Please try again later.'
                );
            message.reply({ embeds: [errorEmbed] });
        }
    },
};
