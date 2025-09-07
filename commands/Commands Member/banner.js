const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');

module.exports = {
    name: 'banner',
    description: 'Displays the banner of your clan.',
    async execute(message) {
        try {
            const userId = message.author.id; // Get the user ID from the message author

            // Check if the user is in a clan
            const clans = await ClanManager.find({
                guildId: message.guild.id,
                $or: [
                    { leaders: userId },
                    { coLeaders: userId },
                    { members: userId }
                ]
            });

            if (!clans || clans.length === 0) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#571E67')
                        .setDescription('- <:info:1406886036344406096> You are not a member of any clan!')]
                });
            }

            // Assuming you want to show the first clan that the user is part of
            const clan = clans[0]; // Select the first clan from the list

            // Create the embed to display the avatar
            const bannerEmbed = new EmbedBuilder()
            .setAuthor({ name: `Clan Banner for ${clan.name}`, iconURL: clan.avatar || message.client.user.displayAvatarURL() })
                .setColor(clan.color || '#571E67')
                .setFooter({ text: 'To set or change your clan\'s banner, use the command: `setbanner <banner_url>`.', iconURL: clan.avatar || message.client.user.displayAvatarURL() })
                .setImage(clan.banner || 'https://example.com/default-avatar.png') // Use a default avatar if none is set

            // Send the embed message
            message.reply({ embeds: [bannerEmbed] });

        } catch (error) {
            console.error(error);
            message.reply({
                embeds: [new EmbedBuilder().setColor('#571E67').setDescription('An error occurred while retrieving the clan avatar.')]
            });
        }
    }
};
