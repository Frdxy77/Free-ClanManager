const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');

module.exports = {
    name: 'setbanner',
    description: 'Set a custom banner for your clan',
    async execute(message, args) {
        try {
            const bannerUrl = args[0];

            // Check if banner URL is provided
            if (!bannerUrl) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('<:info:1406886036344406096>・Please provide a valid banner URL.')]
                });
            }

            // Check if the user is a leader of any clan
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                leaders: message.author.id
            });

            if (!clan) {
                return message.reply({ embeds: [new EmbedBuilder()                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
.setColor('#571E67').setDescription('<:info:1406886036344406096>・You must be a clan leader to set the avatar.')] });
            }

            // Respond if the user is not in any clan
            if (!clan) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('<:info:1406886036344406096>・You are not in any clan!')]
                });
            }

            // Update the banner if the user is a leader
            clan.banner = bannerUrl;
            await clan.save();

            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(clan.color || '#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:yes:1406887482984759386>・Clan banner has been updated successfully!')]  // Displays the updated banner as an image preview
            });
        } catch (error) {
            console.error(error);
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('An error occurred while setting the clan banner.')]
            });
        }
    }
};
