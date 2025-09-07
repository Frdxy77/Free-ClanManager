const { EmbedBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'setvoice-category',
    description: 'Set the category for voice channels in the clans system',
    async execute(message, args) {
        try {
            // Check if the user has Administrator permissions
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                const permissionEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - You need Administrator permissions to set the voice channel category!');
                return message.channel.send({ embeds: [permissionEmbed] });
            }

            // Check if a category ID is provided
            const categoryId = args[0];
            const category = message.guild.channels.cache.get(categoryId);

            // Validate the category ID and type
            if (!category || category.type !== ChannelType.GuildCategory) {
                const categoryErrorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - Please provide a valid category ID for voice channels.');
                return message.channel.send({ embeds: [categoryErrorEmbed] });
            }

            // Find or create the guild configuration
            let config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                config = new GuildConfig({ guildId: message.guild.id });
            }

            // Set the voice channel category
            config.categoryVoiceId = categoryId; // Ensure this field exists in the GuildConfig schema
            await config.save();

            // Confirmation embed
            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription(`> - The voice channel category has been successfully set to <#${categoryId}>.`);

            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error('Error setting voice channel category:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - An error occurred while setting the voice channel category.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
