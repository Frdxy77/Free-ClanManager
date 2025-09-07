const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');
const LoggingConfig = require('../../models/logging-config');

module.exports = {
    name: 'adduser',
    description: 'Invite a member to join your clan',
    async execute(message, args) {
        try {
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({
                                name: message.author.tag,
                                iconURL: message.author.displayAvatarURL({ dynamic: true }),
                                url: 'https://discord.gg/CCPdkGnUDm',
                            })
                            .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.'),
                    ],
                });
            }

            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                $or: [{ leaders: message.author.id }, { coLeaders: message.author.id }],
            });

            if (!clan) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({
                                name: message.author.tag,
                                iconURL: message.author.displayAvatarURL({ dynamic: true }),
                                url: 'https://discord.gg/CCPdkGnUDm',
                            })
                            .setDescription('<:info:1406886036344406096>・You are not a leader or co-leader of any clan.'),
                    ],
                });
            }

            if (!args[0]) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({
                                name: message.author.tag,
                                iconURL: message.author.displayAvatarURL({ dynamic: true }),
                                url: 'https://discord.gg/CCPdkGnUDm',
                            })
                            .setDescription('<:info:1406886036344406096>・Please provide a valid user.'),
                    ],
                });
            }

            const member =
                message.mentions.members.first() ||
                (await message.guild.members.fetch(args[0]).catch(() => null));

            if (!member) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({
                                name: message.author.tag,
                                iconURL: message.author.displayAvatarURL({ dynamic: true }),
                                url: 'https://discord.gg/CCPdkGnUDm',
                            })
                            .setDescription('<:info:1406886036344406096>・Please mention a valid member to add to your clan.'),
                    ],
                });
            }

            if ([...clan.members, ...clan.leaders, ...clan.coLeaders].includes(member.id)) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                            .setAuthor({
                                name: message.author.tag,
                                iconURL: message.author.displayAvatarURL({ dynamic: true }),
                                url: 'https://discord.gg/CCPdkGnUDm',
                            })
                            .setDescription('<:info:1406886036344406096>・This member is already in your clan!'),
                    ],
                });
            }

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('acceptInvite')
                    .setLabel('Accept')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId('denyInvite')
                    .setLabel('Decline')
                    .setStyle(ButtonStyle.Danger)
            );

            // Removed the DM send part here

            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                        .setDescription(`<:yes:1406887482984759386>・The invitation has been sent to ${member}.`),
                ],
            });

            // Log the invitation in the log channel
            const loggingConfig = await LoggingConfig.findOne({ guildId: message.guild.id });
            if (loggingConfig && loggingConfig.logChannelId) {
                const logChannel = message.guild.channels.cache.get(loggingConfig.logChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor('#571E67')
                        .setTitle('Clan Invitation Sent')
                        .setDescription(
                            `${message.author} invited ${member} to join the clan **${clan.name}**.`
                        )
                        .setTimestamp();
                    await logChannel.send({ embeds: [logEmbed] });
                }
            }

            const inviteMessage = await message.channel.send({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                        .setAuthor({
                            name: `${clan.name} Clan Invite`,
                            iconURL: message.guild.iconURL(),
                        })
                        .setDescription(
                            `👋・${message.author} has invited ${member} to join the clan **${clan.name}**.\n\n🛠・${member}, please accept or decline the invitation.`
                        ),
                ],
                components: [row],
            });

            const collector = inviteMessage.createMessageComponentCollector({
                time: 30000,
                max: 1,
                filter: (interaction) => interaction.user.id === member.id,
            });

            collector.on('collect', async (interaction) => {
                await interaction.deferUpdate();

                if (interaction.customId === 'acceptInvite') {
                    clan.members.push(member.id);
                    await clan.save();

                    const role = message.guild.roles.cache.get(clan.roleId);
                    if (role) {
                        await member.roles.add(role);
                        await interaction.followUp({
                            embeds: [
                                new EmbedBuilder()
                                    .setColor('#571E67')
                                    .setDescription('<:yes:1406887482984759386>・You have successfully joined the clan!'),
                            ],
                            ephemeral: true,
                        });
                    } else {
                        await interaction.followUp({
                            embeds: [
                                new EmbedBuilder()
                                    .setColor('#571E67')
                                    .setDescription('<:info:1406886036344406096>・The specified clan role does not exist.'),
                            ],
                            ephemeral: true,
                        });
                    }

                    // Log the acceptance in the log channel
                    if (loggingConfig && loggingConfig.logChannelId) {
                        const logChannel = message.guild.channels.cache.get(loggingConfig.logChannelId);
                        if (logChannel) {
                            const logEmbed = new EmbedBuilder()
                                .setColor('#571E67')
                                .setTitle('Clan Invitation Accepted')
                                .setDescription(`${member} accepted the invitation to join the clan **${clan.name}**.`)
                                .setTimestamp();
                            await logChannel.send({ embeds: [logEmbed] });
                        }
                    }
                } else if (interaction.customId === 'denyInvite') {
                    await interaction.followUp({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#571E67')
                                .setDescription('<:refuser:1363954991676784750>・You have declined the invitation.'),
                        ],
                        ephemeral: true,
                    });

                    // Log the decline in the log channel
                    if (loggingConfig && loggingConfig.logChannelId) {
                        const logChannel = message.guild.channels.cache.get(loggingConfig.logChannelId);
                        if (logChannel) {
                            const logEmbed = new EmbedBuilder()
                                .setColor('#571E67')
                                .setTitle('Clan Invitation Declined')
                                .setDescription(`${member} declined the invitation to join the clan **${clan.name}**.`)
                                .setTimestamp();
                            await logChannel.send({ embeds: [logEmbed] });
                        }
                    }
                }
                await inviteMessage.delete();
            });

            collector.on('end', async (collected) => {
                if (!collected.size) {
                    await inviteMessage.edit({
                        content: '<:info:1406886036344406096>・The invitation has expired.',
                        components: [],
                    });
                    setTimeout(() => inviteMessage.delete(), 5000);
                }
            });
        } catch (error) {
            console.error(error);
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#FF0000')
                        .setDescription('<:info:1406886036344406096>・An unexpected error occurred while processing the clan invitation.'),
                ],
            });
        }
    },
};
