const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const Prime = require('../../models/prime-guilds');

module.exports = {
    name: 'set-clan-bio',
    description: 'Set a bio or description for a specified clan (Guild Premium Only)',
    async execute(message, args) {
        try {
            // Check if the guild is premium
            const premiumGuild = await Prime.findOne({ guildId: message.guild.id });

            if (!premiumGuild || !premiumGuild.isPremium) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・Your guild must be a **[Premium](https://discord.gg/8ndhM6A8RT)** guild to set a clan bio!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Find the clan where the user is a leader or co-leader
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
                    .setDescription('<:info:1406886036344406096>・You are not a leader or co-leader of any clan!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Get the bio text from the arguments
            const bioText = args.join(' ');
            if (!bioText) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setDescription('<:info:1406886036344406096>・Please provide a bio text.');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Set the bio for the clan
            clan.bio = bioText;
            await clan.save();

            const embed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
                .setDescription(`<:yes:1406887482984759386>・Clan Bio has been updated successfully!`)
                .setFooter({ text: `Updated by ${message.author.tag} | Bio : ${bioText}`, iconURL: message.author.displayAvatarURL() })
                .setTimestamp();

            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error setting clan bio:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('An error occurred while setting the clan bio. Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
