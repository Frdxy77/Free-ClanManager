const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'rem-manager',
    description: 'Remove the role for Managers in the clans system',
    async execute(message) {
        // Check if the user has Administrator permissions
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const noPermissionEmbed = new EmbedBuilder()
                .setColor('#571E67') // Red color for error
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - You need Administrator permissions to remove the Manager role!');

            return message.channel.send({ embeds: [noPermissionEmbed], ephemeral: true });
        }

        try {
            // Find the guild configuration
            const config = await GuildConfig.findOne({ guildId: message.guild.id });

            if (!config || !config.roles.manager) {
                const noManagerRoleEmbed = new EmbedBuilder()
                    .setColor('#571E67') // Red color for error
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - No Manager role is currently set in this server.');

                return message.channel.send({ embeds: [noManagerRoleEmbed], ephemeral: true });
            }

            // Remove the Manager role
            config.roles.manager = null; // Set the Manager role to null
            await config.save(); // Save the configuration

            // Send confirmation embed
            const embed = new EmbedBuilder()
                .setColor('#571E67') // Gold color for success
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - The Manager role has been successfully removed.');

            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error removing Manager role:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67') // Red color for error
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - An error occurred while removing the Manager role. Please try again later.');

            message.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};
