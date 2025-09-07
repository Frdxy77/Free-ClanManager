const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'clan-info',
    description: 'Get information about your clan or a specific clan by ID',
    async execute(message, args) {
        try {
            // Fetch the guild configuration
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setup = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.')
                return message.reply({embeds: [setup]});
            }

            let clan;

            // Check if a clan ID was provided
            if (args.length > 0) {
                const clanId = args[0]; // First argument as clan ID
                clan = await ClanManager.findOne({ guildId: message.guild.id, clanId });

                if (!clan) {
                    const notFoundEmbed = new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription(`<:info:1406886036344406096>・No clan found with ID: ${clanId}.`);
                    return message.channel.send({ embeds: [notFoundEmbed] });
                }
            } else {
                // No ID provided, prompt for a clan ID
                const idPromptEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・Please provide a clan ID!');
                return message.channel.send({ embeds: [idPromptEmbed] });
            }

            // Retrieve clan information if the clan was found
            const clanName = clan.name;
            const clanRoleId = clan.roleId;
            const leadersIds = clan.leaders; // Updated to leaders
            const clanId = clan.clanId;
            const coLeaderIds = clan.coLeaders || [];
            const voiceChannelId = clan.channels.voice;
            const textChannelId = clan.channels.text;

            // Get the role object for displaying member count
            const role = message.guild.roles.cache.get(clanRoleId);
            if (!role) {
                const roleNotFoundEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・Clan role could not be found in this server.');
                return message.channel.send({ embeds: [roleNotFoundFoundEmbed] });
            }

            // Retrieve leader mentions
            const leaderMentions = leadersIds.length > 0
                ? leadersIds.map(id => `<@${id}>`).join(', ')
                : 'No leaders set';

            // Retrieve co-leader usernames
            const coLeaderMentions = coLeaderIds.length > 0
                ? coLeaderIds.map(id => {
                    const member = message.guild.members.cache.get(id);
                    return member ? `<@${id}>` : `User with ID ${id} not found`;
                }).join(', ')
                : 'None';

            // Retrieve voice and text channel mentions
            const voiceChannel = message.guild.channels.cache.get(voiceChannelId);
            const textChannel = message.guild.channels.cache.get(textChannelId);
            const voiceChannelMention = voiceChannel ? `<#${voiceChannel.id}>` : 'No voice channel set';
            const textChannelMention = textChannel ? `<#${textChannel.id}>` : 'No text channel set';

            // Create an embed to display clan information
            const clanInfoEmbed = new EmbedBuilder()
                .setColor(clan.color ||'#571E67')
                .setAuthor({ name: 'Your Clan Information:', iconURL: clan.avatar || message.guild.iconURL({ dynamic: false, size: 256 }) })
                .setImage(clan.banner && isValidURL(clan.banner) ? clan.banner : null) // Check if banner is a valid URL
                .setThumbnail(clan.avatar && isValidURL(clan.avatar) ? clan.avatar : message.guild.iconURL({ dynamic: true, size: 256 })) // Check if avatar is valid
                .addFields(
                    { name: '・Clan Leaders', value: leaderMentions, inline: true },
                    { name: '・Clan ID', value: clanId, inline: true },
                    { name: '・Clan Role', value: `<@&${clanRoleId}>` },
                    { name: '・Member Count', value: role.members.size.toString(), inline: true },
                    { name: '・Co-Leaders', value: coLeaderMentions, inline: true },
                    { name: '・Clan Name', value: clanName, inline: true },
                    { name: '・Clan Voice', value: voiceChannelMention, inline: true }, // Added voice channel
                    { name: '・Clan Chat', value: textChannelMention, inline: true }   // Added text channel
                )
                .setFooter({ text: `Clan ID : ${clanId} | Requested by ${message.author.tag}`, iconURL: clan.avatar ||message.author.displayAvatarURL({ dynamic: true }) });

            message.channel.send({ embeds: [clanInfoEmbed] });

        } catch (error) {
            console.error(error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('An error occurred while retrieving clan information.');
            message.channel.send({ embeds: [errorEmbed] });
        }
    }
};

// Function to validate URLs
function isValidURL(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;  
    }
}
