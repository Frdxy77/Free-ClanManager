const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const GuildConfig = require('../../models/guild-config'); // Import GuildConfig model
const LoggingConfig = require('../../models/logging-config'); // Import LoggingConfig model

module.exports = {
    name: 'count',
    description: 'Displays the number of servers the bot is in and allows you to select a guild to view its configuration.',
    aliases: ['serverlist', 'guildcount'],
    async execute(message) {
        // Bot owner check
        const botOwnerIds = ['589605504146472960', '356405535471566848', 'YOUR_THIRD_ID']; // Add any additional bot owner IDs here

        if (!botOwnerIds.includes(message.author.id)) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                        .setAuthor({ 
                            name: message.author.tag, 
                            iconURL: message.author.displayAvatarURL({ dynamic: true }), 
                            url: 'https://discord.gg/CCPdkGnUDm' 
                        })
                        .setDescription('<:info:1406886036344406096>・You do not have permission to use this command.')
                ]
            });
        }

        // Fetching all guilds the bot is in and creating the select menu
        const guilds = message.client.guilds.cache.map(guild => ({
            label: guild.name,
            value: guild.id,
        }));

        if (guilds.length === 0) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#FF0000')
                        .setDescription('The bot is not in any guilds.')
                ]
            });
        }

        // Building the select menu for guilds
        const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId('guild_select')
                .setMaxValues(1)
                .setMinValues(1)
                .setPlaceholder('Select a Guild')
                .addOptions(guilds)
        );

        // Send the embed with the select menu
        const sentMessage = await message.channel.send({
            embeds: [
                new EmbedBuilder()
                    .setColor('#571E67') // Green color for success
                    .setDescription('Please select a guild to view its configuration.')
            ],
            components: [row]
        });

        // Handle the selection interaction
        const filter = (interaction) => interaction.customId === 'guild_select' && interaction.user.id === message.author.id;
        const collector = sentMessage.createMessageComponentCollector({
            filter
        });

        collector.on('collect', async (interaction) => {
            const selectedGuildId = interaction.values[0];
            const selectedGuild = message.client.guilds.cache.get(selectedGuildId);

            if (selectedGuild) {
                // Fetch the guild's config from the database
                const selectedConfig = await GuildConfig.findOne({ guildId: selectedGuildId });
                if (!selectedConfig) {
                    return interaction.reply({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#571E67')
                                .setDescription('No configuration found for this guild. Please run the setup command first.')
                        ],
                        ephemeral: true
                    });
                }

                // Fetching roles and categories from guild cache
                const category = selectedConfig.categoryId ? selectedGuild.channels.cache.get(selectedConfig.categoryId) : null;
                const categoryVoice = selectedConfig.categoryVoiceId ? selectedGuild.channels.cache.get(selectedConfig.categoryVoiceId) : null;
                const clanOfWeekRole = selectedConfig.roles.clanOfWeek ? selectedGuild.roles.cache.get(selectedConfig.roles.clanOfWeek) : null;
                const leaderRole = selectedConfig.roles.leader ? selectedGuild.roles.cache.get(selectedConfig.roles.leader) : null;
                const coLeaderRole = selectedConfig.roles.coLeader ? selectedGuild.roles.cache.get(selectedConfig.roles.coLeader) : null;
                const managerRole = selectedConfig.roles.manager ? selectedGuild.roles.cache.get(selectedConfig.roles.manager) : null;

                // Fetching logging configuration
                const loggingConfig = await LoggingConfig.findOne({ guildId: selectedGuildId });
                const logChannelId = loggingConfig ? loggingConfig.logChannelId : null;
                const logChannel = logChannelId ? selectedGuild.channels.cache.get(logChannelId) : null;

                // Build embed for the selected guild's configuration
                const embed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setThumbnail(selectedGuild.iconURL({ dynamic: false, size: 256 }))
                    .setAuthor({
                        name: `${selectedGuild.name} Clans System Configuration`,
                        iconURL: selectedGuild.iconURL({ dynamic: false, size: 256 }),
                        url: 'https://discord.gg/CCPdkGnUDm'
                    })
                    .addFields(
                        { name: 'Command Prefix', value: `\`${selectedConfig.prefix}\``, inline: true },
                        { name: 'Chat Category ID', value: category ? category.id : `${selectedConfig.prefix}setchats-category`, inline: true },
                        { name: 'Voice Category ID', value: categoryVoice ? categoryVoice.id : `${selectedConfig.prefix}setvoice-category`, inline: true },
                        { name: 'Clan of the Week Role', value: clanOfWeekRole ? `\`@${clanOfWeekRole.name}\`` : `${selectedConfig.prefix}set-clan-of-the-week`, inline: true },
                        { name: 'Leader Role', value: leaderRole ? `\`@${leaderRole.name}\`` : `${selectedConfig.prefix}set-leader`, inline: true },
                        { name: 'Co-Leader Role', value: coLeaderRole ? `\`@${coLeaderRole.name}\`` : `${selectedConfig.prefix}set-coleader`, inline: true },
                        { name: 'Manager Role', value: managerRole ? `\`@${managerRole.name}\`` : `${selectedConfig.prefix}set-manager`, inline: true },
                        { name: 'Log Channel', value: logChannel ? `\`#${logChannel.name}\`` : `${selectedConfig.prefix}setclans-logs`, inline: true }
                    )
                    .setFooter({
                        text: `Guild ID: ${selectedGuild.id}`,
                        iconURL: selectedGuild.iconURL({ dynamic: false, size: 256 })
                    })
                    .setTimestamp();

                // Reply with the configuration of the selected guild
                await interaction.update({ embeds: [embed], components: [] });
            }
        });

        collector.on('end', () => {
            sentMessage.edit({
                components: [] // Disable the select menu after timeout
            });
        });
    }
};
