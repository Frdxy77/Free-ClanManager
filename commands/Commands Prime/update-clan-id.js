const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const Prime = require('../../models/prime-guilds'); // Import the prime schema
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'update-clan-id',
    description: 'Update the clan ID for a specified clan (Guild Premium Only)',
    async execute(message, args) {
        try {
            // Fetch guild configuration to get the Manager role ID
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setup = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.');
                return message.reply({ embeds: [setup] });
            }

            const managerRole = config.roles.manager;  // Retrieve the manager role ID from config

            // Check if the user has the Manager role
            if (!message.member.roles.cache.has(managerRole)) {
                const noPermissionEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('・You do not have the required Manager role to update the clan ID.');
                return message.channel.send({ embeds: [noPermissionEmbed] });
            }

            // Check if the guild is premium
            const premiumGuild = await Prime.findOne({ guildId: message.guild.id });
            if (!premiumGuild || !premiumGuild.isPremium) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・Your guild must be a **[Premium](https://discord.gg/8ndhM6A8RT)** guild to set a clan id!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Validate clan IDs from arguments
            const oldClanId = args[0]; // The first argument is the current clan ID
            const newClanId = args[1]; // The second argument is the new clan ID

            if (!oldClanId || !newClanId) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・Please provide both the old clan ID and the new clan ID!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Fetch the clan by the old ID
            const clan = await ClanManager.findOne({ clanId: oldClanId, guildId: message.guild.id });
            if (!clan) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm' })
                    .setDescription('<:info:1406886036344406096>・Clan not found! Please check the clan ID.');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Update the clan ID
            clan.clanId = newClanId;
            await clan.save();

            // Create an embed to confirm the update
            const embed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription(`<:yes:1406887482984759386>・Clan ID has been updated successfully!`)
                .setFooter({ text: `Updated by ${message.author.tag} | New Clan ID : ${newClanId}`, iconURL: message.author.displayAvatarURL() })
                .setTimestamp();

            // Send confirmation message
            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error updating clan ID:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('・An error occurred while updating the clan ID. Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
