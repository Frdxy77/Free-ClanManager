const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const Prime = require('../../models/prime-guilds');

module.exports = {
    name: 'myclan',
    description: 'View your clan information',
    async execute(message, args) {
        try {
            // Check if the user's guild has a premium subscription
            const primeGuild = await Prime.findOne({ guildId: message.guild.id, isPremium: true });

            // Check if user is in a clan
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                $or: [
                    { leaders: message.author.id },
                    { coLeaders: message.author.id },
                    { members: message.author.id }
                ]
            });

            if (!clan) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setAuthor({
                            name: message.author.tag,
                            iconURL: message.author.displayAvatarURL({ dynamic: true }),
                            url: 'https://discord.gg/CCPdkGnUDm'
                        })
                        .setColor('#571E67')
                        .setDescription('<:info:1406886036344406096>・You are not in any clan!')
                    ]
                });
            }

            const totalMembers = clan.members.length + clan.leaders.length + clan.coLeaders.length;
            const voiceChannelId = clan.channels.voice;
            const textChannelId = clan.channels.text;
            const voiceChannel = message.guild.channels.cache.get(voiceChannelId);
            const textChannel = message.guild.channels.cache.get(textChannelId);
            const voiceChannelMention = voiceChannel ? `<#${voiceChannel.id}>` : 'No voice channel set';
            const textChannelMention = textChannel ? `<#${textChannel.id}>` : 'No text channel set';

            // Create the main embed
            const embed = new EmbedBuilder()
                .setAuthor({
                    name: `Your Clan information: ${clan.name}`,
                    iconURL: clan.avatar || message.guild.iconURL({ dynamic: true, size: 256 })
                })
                .setColor(clan.color || '#571E67') // Use clan color or default
                .setImage(clan.banner && isValidURL(clan.banner) ? clan.banner : null) // Check if banner is a valid URL
                .setThumbnail(clan.avatar && isValidURL(clan.avatar) ? clan.avatar : message.guild.iconURL({ dynamic: true, size: 256 })) // Check if avatar is valid
                .addFields(
                    { 
                        name: `<:owners:1303889305504186388>・Leaders:`,
                        value: clan.leaders.length ? clan.leaders.map(id => `<@${id}>`).join('\n') : 'None',
                        inline: false 
                    },
                    { 
                        name: `・Co-Leaders: (${clan.coLeaders.length}/6)`,
                        value: clan.coLeaders.length ? [...new Set(clan.coLeaders)].map(id => `<@${id}>`).join('\n') : '\`None\`',
                        inline: true 
                    },
                    { 
                        name: '<:members:1303889306946900019>・Member Count:',
                        value: `\`${totalMembers}/475\``,
                        inline: true 
                    },
                    { name: '・Clan Voice:', value: voiceChannelMention, inline: true }, 
                    { name: '・Clan Chat:', value: textChannelMention, inline: true }, 
                    { 
                        name: '・Clan Role:',
                        value: clan.roleId ? `<@&${clan.roleId}>` : 'No Role Assigned', // Check if clan role exists
                        inline: true 
                    }
                )
                .setFooter({ text: `Clan ID: ${clan.clanId}`, iconURL: message.guild.iconURL({ dynamic: true, size: 256 }) })
                .setTimestamp(); // Add a timestamp for when the embed was sent

            // Add bio in description if the guild has premium
            if (primeGuild && clan.bio) {
                embed.setDescription(`<:guide:1363940744892649642>・**Bio**:\n\`\`\`${clan.bio}\`\`\``);
            }

            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error(error);
            message.reply({
                embeds: [new EmbedBuilder()
                    .setAuthor({
                        name: message.author.tag,
                        iconURL: message.author.displayAvatarURL({ dynamic: true }),
                        url: 'https://discord.gg/CCPdkGnUDm'
                    })
                    .setColor('#571E67')
                    .setDescription('An error occurred while fetching clan information!')
                ]
            });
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
