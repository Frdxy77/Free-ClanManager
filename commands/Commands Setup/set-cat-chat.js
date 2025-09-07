const { EmbedBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'setchats-category',
    description: 'Set the category for chat channels in the clans system',
    async execute(message, args) {
        try {
            // Check if the user has Administrator permissions
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                const permissionEmbed = new EmbedBuilder()
                    .setColor('#FF0000') // Changed to red for permission error
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('> - You need Administrator permissions to set the chat channel category!');
                return message.channel.send({ embeds: [permissionEmbed] });
            }

            // Check if a category ID is provided
            const categoryId = args[0];
            const category = message.guild.channels.cache.get(categoryId);

            // Validate the category ID and type
            if (!category || category.type !== ChannelType.GuildCategory) {
                const categoryErrorEmbed = new EmbedBuilder()
                    .setColor('#FF0000') // Changed to red for error message
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('> - Please provide a valid category ID for chat channels.');
                return message.channel.send({ embeds: [categoryErrorEmbed] });
            }

            // Find or create the guild configuration
            let config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                config = new GuildConfig({ guildId: message.guild.id });
            }

            // Set the chat channel category (ensure `categoryChatId` exists in your schema)
            config.categoryId = categoryId; // Assuming you want to store it under 'categoryId' instead of 'categoryChatId'
            await config.save();

            // Confirmation embed
            const successEmbed = new EmbedBuilder()
                .setColor('#00FF00') // Changed to green for success
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription(`> - The chat channel category has been successfully set to <#${categoryId}>.`);

            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error('Error setting chat channel category:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000') // Red for error messages
                .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                .setDescription('- An error occurred while setting the chat channel category.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
