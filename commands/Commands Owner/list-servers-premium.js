const {
    ActionRowBuilder,
    StringSelectMenuBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    Events
} = require('discord.js');
const Prime = require('../../models/prime-guilds');

module.exports = {
    name: 'list-servers-premium',
    description: 'Comprehensive premium servers management',
    async execute(message) {
        try {
            const botOwnerIds = ['589605504146472960', '356405535471566848'];

            if (!botOwnerIds.includes(message.author.id)) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#FF0000')
                            .setDescription('- <:info:1406886036344406096> You do not have permission to use this command.')
                    ]
                });
            }

            const premiumGuilds = await Prime.find({
                isPremium: true,
                premiumExpiresAt: { $gt: new Date() }
            });

            const guildDetails = await Promise.all(premiumGuilds.map(async (guild) => {
                try {
                    const fetchedGuild = await message.client.guilds.fetch(guild.guildId);
                    return {
                        id: guild.guildId,
                        name: fetchedGuild.name || 'Unknown Server',
                        icon: fetchedGuild.iconURL({ dynamic: true }) || message.client.user.displayAvatarURL(),
                        memberCount: fetchedGuild.memberCount || 'N/A',
                        ownerId: fetchedGuild.ownerId || 'Unknown',
                        premiumExpiresAt: guild.premiumExpiresAt,
                        joinedAt: fetchedGuild.joinedAt,
                        features: fetchedGuild.features || []
                    };
                } catch {
                    return {
                        id: guild.guildId,
                        name: 'Inaccessible Server',
                        icon: message.client.user.displayAvatarURL(),
                        memberCount: 'Unavailable',
                        ownerId: 'Unknown',
                        premiumExpiresAt: guild.premiumExpiresAt,
                        joinedAt: null,
                        features: []
                    };
                }
            }));

            const buildComponents = (disabled = false) => {
                const selectMenu = new StringSelectMenuBuilder()
                    .setCustomId('premium_server_select')
                    .setPlaceholder(disabled ? 'Menu Closed' : 'Select a Premium Server')
                    .setDisabled(disabled)
                    .addOptions(
                        guildDetails.map((guild) => ({
                            label: guild.name.length > 100 ? guild.name.slice(0, 97) + '...' : guild.name,
                            description: `ID: ${guild.id} | Members: ${guild.memberCount}`,
                            value: guild.id
                        }))
                    );

                const selectRow = new ActionRowBuilder().addComponents(selectMenu);

                const buttonRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('refresh_premium_list')
                        .setLabel(disabled ? 'Menu Closed' : 'Refresh')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(disabled),
                    new ButtonBuilder()
                        .setCustomId('disable_premium_menu')
                        .setLabel(disabled ? 'Menu Closed' : 'Close')
                        .setStyle(disabled ? ButtonStyle.Secondary : ButtonStyle.Danger)
                        .setDisabled(disabled),
                    new ButtonBuilder()
                        .setCustomId('addserverpremium')
                        .setLabel('Add Server')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(disabled)
                );

                return [selectRow, buttonRow];
            };

            const topGuild = guildDetails.sort((a, b) => {
                const memberCountA = typeof a.memberCount === 'number' ? a.memberCount : 0;
                const memberCountB = typeof b.memberCount === 'number' ? b.memberCount : 0;
                return memberCountB - memberCountA;
            })[0];

            const initialEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setTitle('Premium Servers Management')
                .setAuthor({
                    name: `Top Premium Server: ${topGuild?.name || 'N/A'}`,
                    iconURL: topGuild?.icon
                })
                .setThumbnail(topGuild?.icon)
                .setDescription(
                    `Total Premium Servers: ${guildDetails.length}\n\n` +
                    `**Top Server:**\n` +
                    `• Name: \`${topGuild?.name}\`\n` +
                    `• Members: \`${topGuild?.memberCount}\`\n` +
                    `• Server ID: \`${topGuild?.id}\`\n` +
                    `• Premium Expires: <t:${Math.floor(new Date(topGuild?.premiumExpiresAt).getTime() / 1000)}:F>`
                )
                .addFields({
                    name: 'Server Features',
                    value: `\`${topGuild?.features?.length > 0 ? topGuild.features.join(', ') : 'No special features'}\``,
                    inline: false
                })
                .setFooter({
                    text: 'Select a server to view detailed information',
                    iconURL: message.author.displayAvatarURL()
                })
                .setTimestamp();

            const response = await message.reply({
                embeds: [initialEmbed],
                components: buildComponents(false)
            });

            const collector = response.createMessageComponentCollector({
                time: 5 * 60 * 1000
            });

            collector.on('collect', async (interaction) => {
                if (!botOwnerIds.includes(interaction.user.id)) {
                    return interaction.reply({
                        content: 'You do not have permission to interact.',
                        ephemeral: true
                    });
                }

                if (interaction.customId === 'disable_premium_menu') {
                    return interaction.update({ components: buildComponents(true) });
                }

                if (interaction.customId === 'refresh_premium_list') {
                    return interaction.update({
                        embeds: [initialEmbed],
                        components: buildComponents(false)
                    });
                }

                if (interaction.customId === 'addserverpremium') {
                    const modal = new ModalBuilder()
                        .setTitle('Add Premium Server')
                        .setCustomId('add_premium_modal')
                        .addComponents(
                            new ActionRowBuilder().addComponents(
                                new TextInputBuilder()
                                    .setCustomId('server_id')
                                    .setLabel('Server ID')
                                    .setPlaceholder('Enter the Server ID')
                                    .setStyle(TextInputStyle.Short)
                                    .setRequired(true)
                            ),
                            new ActionRowBuilder().addComponents(
                                new TextInputBuilder()
                                    .setCustomId('duration')
                                    .setLabel('Premium Duration (e.g., 30d or 1y)')
                                    .setPlaceholder('30d = 30 days, 1y = 1 year')
                                    .setStyle(TextInputStyle.Short)
                                    .setRequired(true)
                            )
                        );

                    return interaction.showModal(modal);
                }

                const selectedGuildId = interaction.values[0];
                const selectedGuild = guildDetails.find(g => g.id === selectedGuildId);

                if (!selectedGuild) {
                    return interaction.reply({
                        content: 'Could not retrieve server details.',
                        ephemeral: true
                    });
                }

                const detailedEmbed = new EmbedBuilder()
                    .setColor('#0080FF')
                    .setAuthor({
                        name: `Premium Server: ${selectedGuild.name}`,
                        iconURL: selectedGuild.icon
                    })
                    .setThumbnail(selectedGuild.icon)
                    .addFields(
                        { name: 'Server ID', value: `\`${selectedGuild.id}\``, inline: true },
                        { name: 'Members', value: `\`${selectedGuild.memberCount.toString()}\``, inline: true },
                        {
                            name: 'Owner',
                            value: selectedGuild.ownerId !== 'Unknown' ? `<@${selectedGuild.ownerId}>` : 'Unknown',
                            inline: true
                        },
                        {
                            name: 'Premium Expires',
                            value: `<t:${Math.floor(new Date(selectedGuild.premiumExpiresAt).getTime() / 1000)}:F>`,
                            inline: false
                        },
                        {
                            name: 'Server Features',
                            value: `\`${selectedGuild.features.length > 0
                                ? selectedGuild.features.join(', ')
                                : 'No special features'}\``,
                            inline: false
                        }
                    )
                    .setFooter({
                        text: `Requested by ${message.author.tag}`,
                        iconURL: message.author.displayAvatarURL()
                    })
                    .setTimestamp();

                await interaction.update({
                    embeds: [detailedEmbed],
                    components: buildComponents(false)
                });
            });

            message.client.on(Events.InteractionCreate, async interaction => {
                if (!interaction.isModalSubmit()) return;
                if (interaction.customId !== 'add_premium_modal') return;

                const serverId = interaction.fields.getTextInputValue('server_id');
                const duration = interaction.fields.getTextInputValue('duration');

                const match = duration.match(/^(\d+)\s*(d|day|days|y|year|years)$/i);
                if (!match) {
                    return interaction.reply({
                        content: '- <:info:1406886036344406096> Invalid duration format. Please use `7d` for 7 days or `1y` for 1 year.',
                        ephemeral: true
                    });
                }

                const amount = parseInt(match[1]);
                const unit = match[2].toLowerCase();

                let expirationDate;
                if (unit.startsWith('y')) {
                    expirationDate = new Date();
                    expirationDate.setFullYear(expirationDate.getFullYear() + amount);
                } else {
                    expirationDate = new Date(Date.now() + amount * 24 * 60 * 60 * 1000);
                }

                await Prime.findOneAndUpdate(
                    { guildId: serverId },
                    {
                        guildId: serverId,
                        isPremium: true,
                        premiumExpiresAt: expirationDate
                    },
                    { upsert: true }
                );

                return interaction.reply({
                    content: `<:yes:1406887482984759386>・Server with ID \`${guildId}\` is now premium.`,
                    ephemeral: true
                });
            });

            collector.on('end', async () => {
                await response.edit({
                    components: buildComponents(true)
                });
            });

        } catch (error) {
            console.error('Premium servers command error:', error);
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#FF0000')
                        .setDescription('- <:info:1406886036344406096> An error occurred while processing the command.')
                ]
            });
        }
    }
};
