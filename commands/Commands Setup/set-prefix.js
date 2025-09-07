const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'setprefix',
    description: 'Set a new command prefix for the bot.',
    async execute(message, args) {
        try {
            // Check if the user has Administrator permissions
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                const permissionEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - You do not have permission to change the prefix!');
                return message.channel.send({ embeds: [permissionEmbed] });
            }

            // Check if a new prefix was provided
            if (!args[0]) {
                const provideEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - Please provide a new prefix.');
                return message.channel.send({ embeds: [provideEmbed] });
            }

            const newPrefix = args[0];

            // Fetch or create the guild configuration
            let config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                config = new GuildConfig({ guildId: message.guild.id, prefix: newPrefix });
            } else {
                config.prefix = newPrefix;
            }

            // Save the configuration
            await config.save();

            // Create the success embed
            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: 'Prefix Updated', iconURL: message.guild.iconURL({ dynamic: true, size: 256 }) })
                .setDescription(`> - Prefix updated to \`${newPrefix}\``);

            // Send the success embed
            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error('Error setting prefix:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('・An error occurred while setting the new prefix.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
