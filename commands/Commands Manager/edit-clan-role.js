const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config'); // Assuming this is where the manager role ID is stored

module.exports = {
    name: 'edit-clan-role',
    description: 'Edits the associated role for a specified clan.',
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
                        .setDescription('<:info:1406886036344406096>・You do not have the required Manager role to edit the clan role.')]
                });
            }

            // Get the clan ID and the new role ID from the arguments
            const clanId = args[0]; // idclan
            const newRoleId = args[1]; // new role ID

            // Validate the provided role ID
            if (!clanId || !newRoleId || !message.guild.roles.cache.get(newRoleId)) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#571E67')
                        .setDescription('<:info:1406886036344406096>・Usage: `edit-clan-role <clanId> <newRoleId>`')]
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

            // Update the clan's associated role ID
            clan.roleId = newRoleId;
            await clan.save();

            // Send confirmation message
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription(`<:yes:1406887482984759386>・Clan role has been updated successfully to <@&${newRoleId}>.`)]
            });
        } catch (error) {
            console.error(error);
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・An error occurred while updating the clan role.')]
            });
        }
    }
};
