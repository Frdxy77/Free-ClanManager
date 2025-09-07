const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');
const LoggingConfig = require('../../models/logging-config'); // Assuming this model is used for logging configuration

module.exports = {
    name: 'dmclan',
    description: 'Send a direct message to all members, co-leaders, and leaders of your clan.',
    async execute(message, args) {
        try {
            // Fetch the guild configuration to ensure the clan system is set up
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setupEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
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
                const notLeaderEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
                    .setDescription('<:info:1406886036344406096>・You are not a leader or co-leader of any clan.');
                return message.reply({ embeds: [notLeaderEmbed] });
            }

            // Ensure a message to send was provided
            const dmMessageContent = args.join(' ');
            if (!dmMessageContent) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
                    .setDescription('<:info:1406886036344406096>・Please provide a message to send.');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Combine members, co-leaders, and leaders into a single array, excluding duplicates
            const recipients = [...new Set([...clan.members, ...clan.coLeaders, ...clan.leaders])];

            // Send the message to each recipient
            for (const memberId of recipients) {
                const member = await message.guild.members.fetch(memberId).catch(() => null);
                if (member && member.user) {  // Check if member exists and has a user property
                    try {
                        const dmEmbed = new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({ name: `${clan.name} Clan Notification`, iconURL: message.guild.iconURL() })
                            .setDescription(dmMessageContent)
                            .setTimestamp()
                            .setFooter({ text: `Sent by ${message.author.tag}`, iconURL: message.author.displayAvatarURL({ dynamic: true }) });

                        await member.send({ embeds: [dmEmbed], content: `${member.user}` });
                    } catch (error) {
                        console.error(`Could not send DM to ${member.user.tag}:`, error);
                    }
                }
            }

            // Confirm message sent with an embed
            const confirmationEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('- <:yes:1406887482984759386> Your message has been sent to all clan members.')
                .setTimestamp()
                .setFooter({ text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL({ dynamic: true }) });

            message.reply({ embeds: [confirmationEmbed] });

            // Log the action in a logging channel if it's set up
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
                        .setDescription(`${message.author} used the **dmclan** command to send a message to all members of **${clan.name}**.`)
                        .addFields(
                            { name: 'Clan Name', value: clan.name, inline: true },
                            { name: 'Message Content', value: dmMessageContent.substring(0, 1000), inline: true } // Limit content length to 1000 characters
                        )
                        .setTimestamp();
                    logChannel.send({ embeds: [logEmbed] });
                }
            }
        } catch (error) {
            console.error('Error in dmclan command:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('- <:info:1406886036344406096> An error occurred while sending the message to your clan. Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
