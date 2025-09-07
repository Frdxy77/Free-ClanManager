const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'force-add-member',
    aliases: ['forceadd', 'forceaddmember'],
    description: 'Forcefully add a member to a clan (only for managers)',
    async execute(message, args) {
        const createEmbed = (color, description) =>
            new EmbedBuilder()
                .setColor(color)
                .setAuthor({
                    name: message.author.tag,
                    iconURL: message.author.displayAvatarURL({ dynamic: true }),
                    url: 'https://discord.gg/CCPdkGnUDm',
                })
                .setDescription(description);

        try {
            // Check if clan system is set up
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                return message.reply({
                    embeds: [createEmbed('#571E67', '<:info:1406886036344406096>・The clan system has not been set up yet.')],
                });
            }

            // Check if user has the manager role
            const managerRoleId = config.roles?.manager;
            if (!managerRoleId || !message.member.roles.cache.has(managerRoleId)) {
                return message.reply({
                    embeds: [createEmbed('#571E67', '<:info:1406886036344406096>・You do not have permission to use this command.')],
                });
            }

            // Validate user mention or ID
            const member = message.mentions.members.first() || await message.guild.members.fetch(args[0]).catch(() => null);
            if (!member) {
                return message.reply({
                    embeds: [createEmbed('#571E67', '<:info:1406886036344406096>・Please mention a valid member or provide a correct user ID!')],
                });
            }

            // Validate clan name
            const clanName = args.slice(1).join(' ');
            if (!clanName) {
                return message.reply({
                    embeds: [createEmbed('#571E67', '<:info:1406886036344406096>・Please specify a clan name.')],
                });
            }

            // Check if the clan exists
            const clan = await ClanManager.findOne({ guildId: message.guild.id, name: clanName });
            if (!clan) {
                return message.reply({
                    embeds: [createEmbed('#571E67', '<:info:1406886036344406096>・The specified clan does not exist.')],
                });
            }

            // Check if member is already in the clan
            if ([...clan.members, ...clan.coLeaders, ...clan.leaders].includes(member.id)) {
                return message.reply({
                    embeds: [createEmbed('#571E67', '<:info:1406886036344406096>・This member is already in the specified clan!')],
                });
            }

            // Add the member to the clan
            clan.members.push(member.id);
            await clan.save();

            // Assign the clan role if exists
            const role = message.guild.roles.cache.get(clan.roleId);
            if (role) {
                await member.roles.add(role).catch(() => null);
            }

            return message.reply({
                embeds: [
                    createEmbed('#571E67', `<:yes:1406887482984759386>・${member} has been successfully added to the clan **${clan.name}**.`),
                ],
            });
        } catch (error) {
            console.error(error);
            return message.reply({
                embeds: [
                    createEmbed('#571E67', '<:info:1406886036344406096>・An error occurred while forcibly adding the member to the clan.'),
                ],
            });
        }
    },
};
