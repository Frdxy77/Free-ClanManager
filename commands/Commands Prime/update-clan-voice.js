const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager'); // Ensure this path matches your project structure
const Prime = require('../../models/prime-guilds'); // Premium guild check
const GuildConfig = require('../../models/guild-config'); // Guild config for Manager role

module.exports = {
    name: 'update-clan-voice',
    description: 'Update the voice channel ID for a specified clan (Guild Premium Only)',
    async execute(message, args) {
        try {
            // Fetch guild configuration for Manager role
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setupEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.');
                return message.reply({ embeds: [setupEmbed] });
            }

            const managerRole = config.roles.manager;
            if (!managerRole || !message.guild.roles.cache.has(managerRole)) {
                const missingRoleEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・The Manager role is not set up in this server.');
                return message.reply({ embeds: [missingRoleEmbed] });
            }

            // Check if the user has the Manager role
            if (!message.member.roles.cache.has(managerRole)) {
                const noPermissionEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('・You do not have the required Manager role to update the clan voice channel.');
                return message.reply({ embeds: [noPermissionEmbed] });
            }

            // Check if the guild is premium
            const premiumGuild = await Prime.findOne({ guildId: message.guild.id });
            if (!premiumGuild || !premiumGuild.isPremium) {
                const premiumErrorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・Your guild must be a **[Premium](https://discord.gg/8ndhM6A8RT)** guild to update a clan voice channel.');
                return message.reply({ embeds: [premiumErrorEmbed] });
            }

            // Validate clan ID and new voice channel ID from arguments
            const [clanId, newVoiceChannelId] = args;
            if (!clanId || !newVoiceChannelId) {
                const missingArgsEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・Please provide both the clan ID and the new voice channel ID.');
                return message.reply({ embeds: [missingArgsEmbed] });
            }

            // Check if the voice channel exists in the guild
            const voiceChannel = message.guild.channels.cache.get(newVoiceChannelId);
            if (!voiceChannel || voiceChannel.type !== 2) { // Type 2 = Voice channel
                const invalidChannelEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・The provided voice channel ID is invalid or does not exist.');
                return message.reply({ embeds: [invalidChannelEmbed] });
            }

            // Fetch the clan by ID
            const clan = await ClanManager.findOne({ clanId: clanId, guildId: message.guild.id });
            if (!clan) {
                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・Clan not found! Please check the clan ID.');
                return message.reply({ embeds: [notFoundEmbed] });
            }

            // Update the voice channel in the `channels` field
            clan.channels.voice = newVoiceChannelId;
            await clan.save();

            // Confirmation message
            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('<:yes:1406887482984759386>・Clan voice channel successfully updated!')
                .addFields(
                    { name: 'Clan ID', value: `\`${clanId}\``, inline: true },
                    { name: 'New Voice Channel', value: `<#${newVoiceChannelId}>`, inline: true }
                )
                .setFooter({ text: `Updated by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
                .setTimestamp();

            message.channel.send({ embeds: [successEmbed] });
        } catch (error) {
            console.error(`Error updating clan voice channel for message: "${message.content}"`, error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('・An unexpected error occurred while updating the clan voice channel. Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
