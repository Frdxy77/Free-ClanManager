const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config'); // Import the GuildConfig model
const LoggingConfig = require('../../models/logging-config'); // Import the LoggingConfig model

module.exports = {
    name: 'delete',
    description: 'Delete an existing clan by name or ID',
    async execute(message, args) {
        try {
            // Fetch the guild configuration from the database
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setup = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - The clan system has not been set up yet.')
                return message.reply({embeds: [setup]});
            }

            // Check if the user has the manager role
            const managerRole = config.roles.manager;
            if (!message.member.roles.cache.has(managerRole)) {
                const noPermissionEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - You do not have the required Manager role to delete a clan.');
                return message.channel.send({ embeds: [noPermissionEmbed] });
            }

            if (args.length < 1) {
                const usageEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - **Usage**: `delete <clan-name or clan-id>`');
                return message.channel.send({ embeds: [usageEmbed] });
            }

            const input = args[0].trim();

            // Determine if input is a 4-digit clan ID or a name
            const searchCriteria = /^\d{4}$/.test(input)
                ? { guildId: message.guild.id, clanId: input } // Clan ID
                : { guildId: message.guild.id, name: new RegExp(`^${input}$`, 'i') }; // Clan name (case-insensitive)

            // Find the clan in the database
            const clan = await ClanManager.findOne(searchCriteria);

            if (!clan) {
                const notFoundEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - Clan not found. Please ensure the clan name or ID is correct.');
                return message.channel.send({ embeds: [notFoundEmbed] });
            }

            // Delete the clan's text and voice channels, if they exist
            const textChannel = message.guild.channels.cache.get(clan.channels.text);
            const voiceChannel = message.guild.channels.cache.get(clan.channels.voice);

            // Confirm deletion of channels
            if (textChannel) {
                await textChannel.delete('Deleting clan text channel');
            }
            if (voiceChannel) {
                await voiceChannel.delete('Deleting clan voice channel');
            }

            // Delete the clan role, if it exists
            const role = message.guild.roles.cache.get(clan.roleId);
            if (role) {
                await role.delete('Deleting clan member role');
            }

            // Log the deletion of the clan
            await logDeletion(clan, message, textChannel, voiceChannel);

            // Delete the clan from the database
            await ClanManager.deleteOne(searchCriteria);

            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription(`> - The clan **${clan.name}** has been successfully deleted.`);
            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error('Error in delete-clan command:', error); // Enhanced error logging
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('An error occurred while deleting the clan! Please try again later.');
            message.channel.send({ embeds: [errorEmbed] });
        }
    }
};

// Helper function to log deletions
async function logDeletion(clan, message, textChannel, voiceChannel) {
    try {
        const loggingConfig = await LoggingConfig.findOne({ guildId: message.guild.id });
        if (loggingConfig && loggingConfig.logChannelId) {
            const logChannel = message.guild.channels.cache.get(loggingConfig.logChannelId);
            if (logChannel) {
                const logEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setThumbnail(message.guild.iconURL({ dynamic: false, size: 256 }))
                    .setAuthor({ name: `Clan Deleted`, iconURL: message.guild.iconURL({ dynamic: false, size: 256 }) })
                    .addFields(
                        { name: '> Clan Name:', value: `**${clan.name}**`, inline: true },
                        { name: '> Clan ID:', value: `${clan.clanId}`, inline: true },
                        { name: '> Deleted By:', value: `<@${message.author.id}>`, inline: true },
                        { name: '> Deleted At:', value: new Date().toLocaleString(), inline: true }
                    )
                    .setTimestamp();
                await logChannel.send({ embeds: [logEmbed] });
            }
        }
    } catch (err) {
        console.error('Error logging deletion:', err);
    }
}
