const { EmbedBuilder } = require('discord.js');
const GuildConfig = require('../../models/guild-config'); // Adjust the path as necessary
const Clan = require('../../models/clans-manager'); // Assuming you have a Clan model with a clan ID

module.exports = {
    name: 'clanweek',
    description: 'Assign the Clan of the Week role to all members of a specified clan.',
    aliases: ['givecotw', 'clanoftheweek'],
    async execute(message, args) {
        try {
            // Fetch guild configuration to get the Clan of the Week role ID
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config || !config.roles.clanOfWeek) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                                                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                            .setDescription('<:info:1406886036344406096>・The Clan of the Week role has not been set up in this server.')
                    ]
                });
            }

            // Get the Clan of the Week role from the guild
            const clanOfWeekRoleId = config.roles.clanOfWeek;
            const clanOfWeekRole = message.guild.roles.cache.get(clanOfWeekRoleId);
            if (!clanOfWeekRole) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                                                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                            .setDescription('<:info:1406886036344406096>・The Clan of the Week role does not exist in this server.')
                    ]
                });
            }

            // Check if a clan ID was provided
            const clanId = args[0];
            if (!clanId) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                                                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                            .setDescription('<:info:1406886036344406096>・Please provide a valid clan ID.')
                    ]
                });
            }

            // Find the clan by ID and check if it exists
            const clan = await Clan.findOne({ guildId: message.guild.id, clanId: clanId });
            if (!clan) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                                                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                            .setDescription('<:info:1406886036344406096>・No clan found with the specified ID.')
                    ]
                });
            }

            // Assign the Clan of the Week role to all members in the specified clan
            const clanMembers = clan.members || [];
            if (clanMembers.length === 0) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                                                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                            .setDescription('<:info:1406886036344406096>・This clan has no members to assign the role to.')
                    ]
                });
            }

            // Loop through each member and assign the role
            for (const memberId of clanMembers) {
                const member = await message.guild.members.fetch(memberId).catch(() => null);
                if (member && !member.roles.cache.has(clanOfWeekRoleId)) {
                    await member.roles.add(clanOfWeekRole);
                }
            }

            // Send a confirmation message
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription(`<:yes:1406887482984759386>・Successfully assigned the Clan of the Week role to all members of the clan **${clan.name}**.`)
                ]
            });
        } catch (error) {
            console.error(error);
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('<:info:1406886036344406096>・An error occurred while assigning the Clan of the Week role.')
                ]
            });
        }
    }
};
