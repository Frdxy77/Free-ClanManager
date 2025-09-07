const { EmbedBuilder } = require('discord.js');
const authority = require('../controller/authority');
const GuildConfig = require('../models/guild-config'); // Adjust path as necessary

// Map to store cooldowns for users
const cooldowns = new Map();

module.exports = {
    name: 'messageCreate',
    async execute(message) {
        try {
            if (message.author.bot) return; // Ignore bot messages
            if (!authority.prefixEnabled) return; // Check if prefix commands are enabled

            // Retrieve the guild configuration to get the prefix
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            const prefix = config ? config.prefix : '+'; // Fallback to default prefix if not set

            if (!message.content.startsWith(prefix)) return; // Ignore messages that don't start with the prefix

            const args = message.content.slice(prefix.length).trim().split(/ +/);
            const commandName = args.shift().toLowerCase();
            let command = message.client.commands.get(commandName);

            // Check for command aliases
            if (!command) {
                for (const cmd of message.client.commands.values()) {
                    if (cmd.aliases && cmd.aliases.includes(commandName)) {
                        command = cmd;
                        break;
                    }
                }
            }

            if (!command) return; // Early return if command doesn't exist

            // Check if the command has a cooldown and if the user is still on cooldown
            if (command.cooldown) {
                const now = Date.now();
                const timestamps = cooldowns.get(command.name) || new Map();
                const cooldownAmount = command.cooldown * 1000; // Convert to milliseconds

                // Check if the user is on cooldown
                if (timestamps.has(message.author.id)) {
                    const expirationTime = timestamps.get(message.author.id) + cooldownAmount;

                    if (now < expirationTime) {
                        const timeLeft = (expirationTime - now) / 1000; 
                        const cooldownEmbed = new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
                            .setDescription(`- <:refuser:1303889299800064071> You are on cooldown for **${timeLeft.toFixed(1)}** more seconds.`);
                        return message.reply({ embeds: [cooldownEmbed] });
                    }
                }

                // Set or update the cooldown for the user
                timestamps.set(message.author.id, now);
                cooldowns.set(command.name, timestamps);

                // Remove cooldown for the user after the cooldown period
                setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);
            }

            // Execute the command, passing the client object
            await command.execute(message, args, message.client);
        } catch (error) {
            console.error('Error in messageCreate event:', error); // Enhanced error logging
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67') // More distinct error color
                .setDescription(`<:info:1406886036344406096> Oops! Something went wrong while processing your request. If this issue persists, please **[Contact Support](https://discord.gg/Qc9zuygR4k)**.`);
            await message.reply({ embeds: [errorEmbed] });
        }
    },
};
