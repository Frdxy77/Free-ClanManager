const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    name: 'leave-server',
    description: 'Allows the bot to leave a specified server (restricted to bot owner or administrators)',
    aliases: ['leaveguild', 'exitserver'],
    async execute(message, args) {
        // Check if the user has the necessary permissions (bot owner or administrator)
        const botOwnerId = '356405535471566848'; // Replace with your actual Discord ID
        if (message.author.id !== botOwnerId) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('<:info:1406886036344406096>・You do not have permission to use this command.')
                ]
            });
        }

        // Check if the server ID is provided and valid
        const guildId = args[0];
        if (!guildId) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('<:info:1406886036344406096>・Please provide a valid server ID.')
                ]
            });
        }

        // Find the server by ID
        const guild = message.client.guilds.cache.get(guildId);
        if (!guild) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('<:info:1406886036344406096>・The bot is not in a server with the specified ID.')
                ]
            });
        }

        try {
            // Leave the server
            await guild.leave();
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription(`<:yes:1406887482984759386>・Successfully left the server **${guild.name}**.`)
                ]
            });
        } catch (error) {
            console.error(error);
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('<:info:1406886036344406096>・An error occurred while trying to leave the server.')
                ]
            });
        }
    }
};
