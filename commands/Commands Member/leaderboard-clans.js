const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'leaderboard',
    description: 'Displays the clan leaderboard based on member count, voice activity, or message count.',
    async execute(message, args) {
        try {
            // Fetch guild configuration
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setupEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.')
                return message.reply({ embeds: [setupEmbed] });
            }

            // Determine the leaderboard type
            const type = args[0] ? args[0].toLowerCase() : 'members';
            const validTypes = ['members', 'voice', 'messages'];

            if (!validTypes.includes(type)) {
                const invalidTypeEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription(`<:info:1406886036344406096>・Invalid type! Please use one of the following: ${validTypes.join(', ')}`)
                return message.reply({ embeds: [invalidTypeEmbed] });
            }

            // Fetch all clans for the guild
            const clans = await ClanManager.find({ guildId: message.guild.id });

            // Check if there are any clans
            if (!clans || clans.length === 0) {
                const noClansEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・There are no clans in this server.');
                return message.channel.send({ embeds: [noClansEmbed] });
            }

            // Sort clans based on the selected type
            clans.sort((a, b) => {
                switch (type) {
                    case 'members':
                        return b.members.length - a.members.length;
                    case 'voice':
                        return (b.voiceActivity || 0) - (a.voiceActivity || 0);
                    case 'messages':
                        return (b.messageCount || 0) - (a.messageCount || 0);
                    default:
                        return 0;
                }
            });

            // Create a formatted list of clans
            const leaderboardList = clans.map((clan, index) => {
                const leaderMention = clan.leaders.length > 0 && message.guild.members.cache.get(clan.leaders[0])
                    ? `<@${clan.leaders[0]}>` 
                    : 'No leader set';
                
                const roleMention = message.guild.roles.cache.get(clan.roleId)
                    ? `<@&${clan.roleId}>`
                    : 'Role not found';

                return `・ \`\`${index + 1}\`\` ${roleMention} - ${leaderMention} : \`\`${clan.clanId}\`\``;
            }).join('\n');

            // Create an embed to display the leaderboard
            const leaderboardEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: 'Clans Leaderboard', iconURL: message.guild.iconURL({ dynamic: false, size: 256 }) })
                .setTitle(`Clan Leaderboard by ${type.charAt(0).toUpperCase() + type.slice(1)}`)
                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                .setDescription(leaderboardList || 'No clans found.')
                .setFooter({ text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL({ dynamic: true }) });

            message.channel.send({ embeds: [leaderboardEmbed] });

        } catch (error) {
            console.error(error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('An error occurred while retrieving the leaderboard. Please try again later.');
            message.channel.send({ embeds: [errorEmbed] });
        }
    }
};
