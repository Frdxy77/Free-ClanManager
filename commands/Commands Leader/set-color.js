const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');

module.exports = {
    name: 'setcolor',
    description: 'Set a custom color for your clan embeds and color role',
    async execute(message, args) {
        try {
            const color = args[0];

            // Check if color is provided and valid (hex color code)
            const colorPattern = /^#([0-9A-F]{3}){1,2}$/i;
            if (!color || !colorPattern.test(color)) {
                return message.reply({ embeds: [new EmbedBuilder()                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
.setColor('#571E67').setDescription('<:info:1406886036344406096>・Please provide a valid hex color code \`(e.g., #571E67)\`.')] });
            }

            // Check if the user is a leader of any clan
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                leaders: message.author.id
            });

            if (!clan) {
                return message.reply({ embeds: [new EmbedBuilder()                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
.setColor('#571E67').setDescription('<:info:1406886036344406096>・You must be a clan leader to set the color.')] });
            }

            if (!clan) {
                return message.reply({ embeds: [new EmbedBuilder()                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
.setColor('#571E67').setDescription('<:info:1406886036344406096>・You must be a clan leader to set the avatar.')] });
            }

            // Update the color
            clan.color = color;
            await clan.save();

            // Create or update the clan role color
            const role = message.guild.roles.cache.get(clan.roleId);
            if (role) {
                await role.setColor(color);
            }

            message.reply({ embeds: [new EmbedBuilder()                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
.setColor(color).setDescription('<:yes:1406887482984759386>・Clan color has been updated successfully!')] });
        } catch (error) {
            console.error(error);
            message.reply({ embeds: [new EmbedBuilder()                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
.setColor('#571E67').setDescription('・An error occurred while setting the clan color.')] });
        }
    }
};
