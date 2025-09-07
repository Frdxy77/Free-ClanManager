const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config'); // Assuming this is where the manager role ID is stored

module.exports = {
    name: 'edit-voice-clan',
    description: 'Edits the voice channel associated with a specified clan.',
    async execute(message, args) {
        try {
            // Retrieve the guild configuration to get the manager role ID
            const guildConfig = await GuildConfig.findOne({ guildId: message.guild.id });
            const managerRoleId = guildConfig?.roles.manager;

            // Check if the user has the manager role
            if (!message.member.roles.cache.has(managerRoleId)) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#571E67')
                        .setDescription('<:info:1406886036344406096>・You do not have the required Manager role to edit the clan voice channel.')]
                });
            }

            // Get the clan ID and new voice channel ID from the arguments
            const clanId = args[0]; // idclan
            const newVoiceChannelId = args[1]; // new voice channel ID

            // Validate the provided voice channel ID
            if (!clanId || !newVoiceChannelId || !message.guild.channels.cache.get(newVoiceChannelId)) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#571E67')
                        .setDescription('<:info:1406886036344406096>・Usage: `edit-voice-clan <clanId> <newVoiceChannelId>`')]
                });
            }

            // Find the clan by guild ID and clan ID
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                clanId: clanId // Ensure this matches your schema
            });

            if (!clan) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#571E67')
                        .setDescription('<:info:1406886036344406096>・Clan not found with the provided ID.')]
                });
            }

            // Update the voice channel ID in the clan's data
            clan.channels.voice = newVoiceChannelId;
            await clan.save();

            // Send confirmation message
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription(`<:yes:1406887482984759386>・Clan voice channel has been updated successfully to <#${newVoiceChannelId}>.`)]
            });
        } catch (error) {
            console.error(error);
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・An error occurred while updating the clan voice channel.')]
            });
        }
    }
};
