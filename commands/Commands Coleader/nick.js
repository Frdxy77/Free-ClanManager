const { EmbedBuilder } = require('discord.js');
const GuildConfig = require('../../models/guild-config');
const ClanManager = require('../../models/clans-manager');
const LoggingConfig = require('../../models/logging-config'); // Import LoggingConfig

module.exports = {
    name: 'nick',
    description: 'Change the nickname of a member in the clan.',
    async execute(message, args) {
        // Check if the command is executed in a guild
        if (!message.guild) return;

        // Verify that the clan system is set up
        const config = await GuildConfig.findOne({ guildId: message.guild.id });
        if (!config) {
            const setupEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.');
            return message.reply({ embeds: [setupEmbed] });
        }

        // Fetch the clan associated with the command
        const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                $or: [
                    { leaders: message.author.id },
                    { coLeaders: message.author.id }
                ]
            });

        // Check if the user is part of a clan
        if (!clan) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('<:info:1406886036344406096>・You are not a member of any clan.');
            return message.reply({ embeds: [errorEmbed] });
        }

        // Check if the user is a leader or co-leader
        if (!(clan.leaders.includes(message.author.id) || clan.coLeaders.includes(message.author.id))) {
            const permissionEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('<:info:1406886036344406096>・You are not a leader or co-leader of this clan.');
            return message.reply({ embeds: [permissionEmbed] });
        }

        // Validate arguments
        if (args.length < 2) {
            const argsEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('<:info:1406886036344406096>・Please provide a user mention and a new nickname.');
            return message.reply({ embeds: [argsEmbed] });
        }

        // Extract the member to change the nickname for
        const memberToChange = message.mentions.members.first();
        if (!memberToChange) {
            const mentionEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('<:info:1406886036344406096>・Please mention a valid member to change their nickname.');
            return message.reply({ embeds: [mentionEmbed] });
        }

        // Check if the member is in the same clan
        if (!clan.members.includes(memberToChange.id)) {
            const notInClanEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('<:info:1406886036344406096>・This user is not in the same clan as you.');
            return message.reply({ embeds: [notInClanEmbed] });
        }

        // Extract the new nickname from the arguments
        const newNickname = args.slice(1).join(' ');
        if (!newNickname) {
            const nicknameEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('<:info:1406886036344406096>・Please provide a new nickname.');
            return message.reply({ embeds: [nicknameEmbed] });
        }

        try {
            // Change the member's nickname
            await memberToChange.setNickname(newNickname);

            // Log the nickname change to the logging system (using LoggingConfig model)
            const loggingConfig = await LoggingConfig.findOne({ guildId: message.guild.id });
            if (loggingConfig && loggingConfig.nicknameChangesChannelId) {
                const logChannel = message.guild.channels.cache.get(loggingConfig.nicknameChangesChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor('#00FF00')
                        .setDescription(`**${memberToChange.user.tag}**'s nickname was changed to **${newNickname}** by **${message.author.tag}**.`)
                        .setTimestamp();
                    logChannel.send({ embeds: [logEmbed] });
                }
            }

            // Create an embed to display the nickname change details
            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({
                    name: `${message.author.tag}`,
                    iconURL: message.author.displayAvatarURL({ dynamic: true, size: 512 }),
                })
                .setDescription(`- <:yes:1406887482984759386> The nickname of **${memberToChange.user.username}** has been changed.`)
                .addFields(
                    { name: '**・Changed By:**', value: `<@${message.author.id}>`, inline: true },
                    { name: '**・Clan Member:**', value: `<@${memberToChange.id}>`, inline: true },
                    { name: '**・New Nickname:**', value: `**${newNickname}**`, inline: true }
                );

            // Send the success embed message
            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error(error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('<:info:1406886036344406096>・An error occurred while changing the nickname. Please ensure I have the **Manage Nicknames** permission.');
            message.channel.send({ embeds: [errorEmbed] });
        }
    }
};
