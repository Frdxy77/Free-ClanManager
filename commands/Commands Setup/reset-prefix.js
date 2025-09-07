const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'resetprefix',
    description: 'Reset the command prefix to the default value.',
    async execute(message) {
        try {

            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                const noPermissionEmbed = new EmbedBuilder()
                    .setColor('#571E67') // Red color for error
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
    
                    .setDescription('> - You need **Administrator** permissions to use this command!');
                return message.channel.send({ embeds: [noPermissionEmbed], ephemeral: true });
            }
            // Fetch the guild configuration
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#571E67') // Red color for error
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - Guild configuration not found. Please contact an admin.');

                return message.channel.send({ embeds: [notFoundEmbed] });
            }

            // Reset the prefix to default (change '+' to your desired default prefix)
            const defaultPrefix = '+';
            config.prefix = defaultPrefix;
            await config.save();

            // Confirmation embed for successful reset
            const embed = new EmbedBuilder()
                .setColor('#571E67') // Green color for success
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription(`> - The command prefix has been reset to: \`${defaultPrefix}\``);

            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error resetting prefix:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67') // Red color for error
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - An error occurred while resetting the prefix. Please try again later.');

            message.channel.send({ embeds: [errorEmbed] });
        }
    }
};
