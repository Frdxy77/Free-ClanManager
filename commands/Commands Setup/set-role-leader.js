const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'set-leader',
    description: 'Set the leader role for clans',
    async execute(message, args) {
        // Check admin permissions
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const permissionEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - You need Administrator permissions to set the leader role!');
            return message.channel.send({ embeds: [permissionEmbed] });
        }

        // Check if role is provided
        const role = message.mentions.roles.first() || message.guild.roles.cache.get(args[0]);
        if (!role) {
            const roleEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - Please mention a valid role or provide a role ID.');
            return message.channel.send({ embeds: [roleEmbed] });
        }

        try {
            // Find or create the guild configuration
            let config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                config = new GuildConfig({ guildId: message.guild.id });
            }

            // Set the leader role
            config.roles.leader = role.id;
            await config.save();

            // Confirmation embed
            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription(`> - The leader role has been successfully set to <@&${role.id}>.`);
            
            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error(error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('・An error occurred while setting the leader role.');
            message.channel.send({ embeds: [errorEmbed] });
        }
    }
};
