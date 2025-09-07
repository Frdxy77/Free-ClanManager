const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config'); // Assuming this is where the manager role ID is stored

module.exports = {
    name: 'edit-chat-clan',
    description: 'Edits the text channel associated with a specified clan.',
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
                        .setDescription('<:info:1406886036344406096>・You do not have the required Manager role to edit the clan chat channel.')]
                });
            }

            // Get the clan ID and new text channel ID from the arguments
            const clanId = args[0]; // idclan
            const newTextChannelId = args[1]; // new text channel ID

            // Validate the provided text channel ID
            if (!clanId || !newTextChannelId || !message.guild.channels.cache.get(newTextChannelId)) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#571E67')
                        .setDescription('<:info:1406886036344406096>・Usage: `edit-chat-clan <clanId> <newTextChannelId>`')]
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

            // Update the text channel ID in the clan's data
            clan.channels.text = newTextChannelId;
            await clan.save();

            // Send confirmation message
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription(`<:yes:1406887482984759386>・Clan chat channel has been updated successfully to <#${newTextChannelId}>.`)]
            });
        } catch (error) {
            console.error(error);
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・An error occurred while updating the clan chat channel.')]
            });
        }
    }
};
