const { EmbedBuilder } = require('discord.js');
const GuildConfig = require('../../models/guild-config'); // Corrected the import

module.exports = {
    name: 'bot-info',
    cooldown: 5,
    description: 'Displays information about the bot.',
    async execute(message) {
        try {
            // Get bot uptime in a readable format
            const uptime = process.uptime();
            const days = Math.floor(uptime / 86400);
            const hours = Math.floor((uptime % 86400) / 3600);
            const minutes = Math.floor((uptime % 3600) / 60);
            const seconds = Math.floor(uptime % 60);

            // Fetch the guild configuration
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            const prefix = config ? config.prefix : '+'; // Default to '+' if config is not found

            // Create the bot info embed
            const embed = new EmbedBuilder()
                .setColor('#571E67')
                .setAuthor({ name: `${message.client.user.username} Info`, iconURL: message.client.user.displayAvatarURL() })
                .setThumbnail(message.client.user.displayAvatarURL())
                .setFooter({ text: `Coded By : DevCord`, iconURL: message.client.user.displayAvatarURL() })
                .addFields(
                    { name: '<:info:1406886036344406096>・Bot Name', value: `\`\`\`yaml\n${message.client.user.username}\`\`\``, inline: true },
                    { name: '<:guide:1363940744892649642>・Uptime', value: `\`\`\`yaml\n${days}d ${hours}h ${minutes}m ${seconds}s\`\`\``, inline: true },
                    { name: '<:info:1363941775844184336>・Servers', value: `\`\`\`yaml\n${message.client.guilds.cache.size}\`\`\``, inline: true },
                    { name: '<:settings:1363940749300859031>・Prefix', value: `\`\`\`yaml\n${prefix}\`\`\``, inline: true },
                    { name: '<:members:1303889306946900019>・Total Users', value: `\`\`\`yaml\n${message.client.users.cache.size}\`\`\``, inline: false },
                    { name: '<:owners:1303889305504186388>・Devs', value: `- [Fredoxy](https://discord.com/users/356405535471566848)\n- [doleerr](https://discord.com/users/589605504146472960)`, inline: true },
                    { name: '<:links:1305948275790319786>・Links', value: `- [Server Support](https://example.com/support)\n- [Invite Me](https://example.com/invite)`, inline: true }
                );

            // Send the embed message
            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error fetching bot info:', error);
            message.reply('An error occurred while retrieving bot information.');
        }
    }
};
