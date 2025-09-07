const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');
const LoggingConfig = require('../../models/logging-config'); // Added LoggingConfig

module.exports = {
    name: 'removeuser',
    description: 'Remove a member from your clan',
    async execute(message, args) {
        try {
            // Fetch the guild configuration
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setupEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.');
                return message.reply({ embeds: [setupEmbed] });
            }

            // Check if the command user is a clan leader or co-leader
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                $or: [
                    { leaders: message.author.id },
                    { coLeaders: message.author.id }
                ]
            });

            if (!clan) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・You are not a leader or co-leader of any clan.');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Fetch the member to be removed
            let member;
            if (message.mentions.members.size > 0) {
                member = message.mentions.members.first();
            } else if (args[0]) {
                // Try to fetch member by ID if an argument is provided
                member = await message.guild.members.fetch(args[0]).catch(() => null);
            }

            // Check if a member was found
            if (!member) {
                const removeMemberEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・Please mention a member or provide their ID to remove from your clan.');
                return message.reply({ embeds: [removeMemberEmbed] });
            }

            // Check if the member is a clan leader
            if (clan.leaders.includes(member.id)) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・You cannot remove a clan leader from the clan!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Check if the member is in the clan
            if (!clan.members.includes(member.id)) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・This member is not in your clan!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Remove the member from the clan and save
            clan.members = clan.members.filter(id => id !== member.id);
            await clan.save();

            // Remove the clan role from the member
            const roleId = clan.roleId;
            const role = message.guild.roles.cache.get(roleId);

            if (role) {
                await member.roles.remove(role).catch(error => {
                    console.error('Failed to remove role:', error);
                    const errorEmbed = new EmbedBuilder()
                        .setColor('#571E67')
                        .setDescription('<:info:1406886036344406096>・There was an issue removing the member role.');
                    return message.reply({ embeds: [errorEmbed] });
                });
            }

            // Send confirmation message
            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription(`<:success:1363940741495390288>・${member} has been successfully removed from the clan: **${clan.name}**.`);
            message.reply({ embeds: [successEmbed] });

            // Log the action in the logging system (if enabled)
            const loggingConfig = await LoggingConfig.findOne({ guildId: message.guild.id });
            if (loggingConfig && loggingConfig.loggingChannelId) {
                const logChannel = message.guild.channels.cache.get(loggingConfig.loggingChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor('#571E67')
                        .setAuthor({ name: 'Clan Action', iconURL: message.author.displayAvatarURL({ dynamic: true }) })
                        .setDescription(`**${message.author.tag}** removed **${member.user.tag}** from the clan **${clan.name}**.`)
                        .addFields(
                            { name: 'Clan Role Removed:', value: `${role ? role.name : 'N/A'}`, inline: true },
                            { name: 'Action Type:', value: 'Remove Member', inline: true }
                        )
                        .setTimestamp();
                    logChannel.send({ embeds: [logEmbed] });
                }
            }

        } catch (error) {
            console.error('Error removing clan member:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('<:info:1406886036344406096>・An error occurred while removing the clan member. Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
