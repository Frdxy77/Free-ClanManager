const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');

module.exports = {
    name: 'userinfo',
    description: 'Display information about a user',
    async execute(message, args) {
        try {
            // Get user from mention, ID, or fallback to the author
            const user = 
                message.mentions.users.first() ||
                (args[0] && message.guild.members.cache.get(args[0])?.user) ||
                message.author;

            const member = await message.guild.members.fetch(user.id);

            // Default values
            let clanRole = 'None';
            let clanId = 'None';
            let addedBy = 'N/A';
            let clanColor = '#571E67';

            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                $or: [
                    { leaders: user.id },
                    { coLeaders: user.id },
                    { members: { $elemMatch: { $in: [user.id] } } },
                    { members: { $elemMatch: { userId: user.id } } }
                ]
            });

            if (clan) {
                clanRole = `<@&${clan.roleId}>`;
                clanId = clan.clanId;
                clanColor = clan.color || clanColor;

                // Look for member object with 'addedBy' if available
                if (Array.isArray(clan.members)) {
                    const memberInfo = clan.members.find(m =>
                        typeof m === 'object' && m.userId === user.id
                    );
                    if (memberInfo?.addedBy) {
                        addedBy = `<@${memberInfo.addedBy}>`;
                    }
                }
            }

            const embed = new EmbedBuilder()
                .setColor(clanColor)
                .setTitle(`User Info for ${user.tag}`)
                .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
                .setDescription(`# <:search:1303901861593616434> **User:** <@${user.id}>`)
                .addFields(
                    { name: '<:members:1303889306946900019>・User ID', value: `\`${user.id}\``, inline: false },
                    { name: '<:info:1406886036344406096>・Clan Role', value: clanRole, inline: false },
                    { name: '<:info:1406886036344406096>・Clan ID', value: `\`${clanId}\``, inline: false },
                    { name: '<:info:1406886036344406096>・Joined Server On', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`, inline: false },
                    { name: '<:info:1406886036344406096>・Added By', value: addedBy, inline: false }
                )
                .setFooter({
                    text: `Requested by ${message.author.tag}`,
                    iconURL: message.author.displayAvatarURL({ dynamic: true })
                });

            await message.channel.send({ embeds: [embed] });
        } catch (error) {
            console.error('Error in userinfo command:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setDescription('<:refuser:1363954991676784750> An error occurred while fetching the user info. Please try again later.');
            await message.reply({ embeds: [errorEmbed] });
        }
    }
};
