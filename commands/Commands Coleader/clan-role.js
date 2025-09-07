const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const LoggingConfig = require('../../models/logging-config');

module.exports = {
    name: 'clanrole',
    description: 'Mentions the role of your clan.',
    cooldown: 5000,
    async execute(message, args, client) {
        const guildId = message.guild.id;
        const userId = message.author.id;

        try {
            const clan = await ClanManager.findOne({
                guildId,
                $or: [
                    { leaders: userId },
                    { coLeaders: userId },
                    { members: userId }
                ]
            });

            if (!clan) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({
                        name: message.author.tag,
                        iconURL: message.author.displayAvatarURL({ dynamic: true }),
                        url: 'https://discord.gg/CCPdkGnUDm'
                    })
                    .setDescription("<:info:1406886036344406096>・You are not a member of any clan.");
                return message.reply({ embeds: [errorEmbed] });
            }

            const roleId = clan.roleId;
            const role = message.guild.roles.cache.get(roleId);

            if (!role) {
                const roleNotFoundEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({
                        name: message.author.tag,
                        iconURL: message.author.displayAvatarURL({ dynamic: true }),
                        url: 'https://discord.gg/CCPdkGnUDm'
                    })
                    .setDescription("<:info:1406886036344406096>・The clan role could not be found in this server.");
                return message.reply({ embeds: [roleNotFoundEmbed] });
            }

            // Send the role mention
            await message.channel.send({ content: `${role}` });

            // Delete user's original command message
            if (message.deletable) {
                await message.delete();
            }

            // Log it
            const loggingConfig = await LoggingConfig.findOne({ guildId: message.guild.id });
            if (loggingConfig && loggingConfig.logChannelId) {
                const logChannel = message.guild.channels.cache.get(loggingConfig.logChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor('#00FF00')
                        .setAuthor({
                            name: message.author.tag,
                            iconURL: message.author.displayAvatarURL({ dynamic: true }),
                            url: 'https://discord.gg/CCPdkGnUDm'
                        })
                        .setDescription(`${message.author} used the **clanrole** command to mention the role for **${clan.name}**.`)
                        .addFields(
                            { name: 'Clan Name', value: clan.name, inline: true },
                            { name: 'Role Mentioned', value: `<@&${roleId}>`, inline: true }
                        )
                        .setTimestamp();
                    logChannel.send({ embeds: [logEmbed] });
                }
            }
        } catch (error) {
            console.error("Error fetching clan role:", error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription("<:info:1406886036344406096>・There was an error retrieving your clan role.");
            message.reply({ embeds: [errorEmbed] });
        }
    },
};
