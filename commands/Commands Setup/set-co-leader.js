const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'set-coleader',
    description: 'Set the role for Co-Leaders in the clans system',
    async execute(message, args) {
        try {
            // Check if the user has Administrator permissions
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                const permissionEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - You need Administrator permissions to set the Co-Leader role!');
                return message.channel.send({ embeds: [permissionEmbed] });
            }

            // Check if a role is provided
            const role = message.mentions.roles.first() || message.guild.roles.cache.get(args[0]);
            if (!role) {
                const roleEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - Please mention a valid role or provide a role ID.');
                return message.channel.send({ embeds: [roleEmbed] });
            }

            // Find or create the guild configuration
            let config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                config = new GuildConfig({ guildId: message.guild.id });
            }

            // Set the Co-Leader role
            config.roles.coLeader = role.id;
            await config.save();

            // Confirmation embed
            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription(`> - The Co-Leader role has been successfully set to <@&${role.id}>.`);
            
            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error('Error setting Co-Leader role:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('・An error occurred while setting the Co-Leader role.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
