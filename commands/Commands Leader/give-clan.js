const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config'); // Import GuildConfig model

module.exports = {
    name: 'give-clan',
    description: 'Transfer clan leadership to another member',
    usage: '+give-clan <@user/userID>',
    cooldown: 5000,
    async execute(message, args, client) {
        try {
            // Check if a user was specified
            if (!args[0]) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                            .setDescription('<:info:1406886036344406096>・Please specify a user (mention or ID) to transfer clan leadership to.')
                    ]
                });
            }

            // Get the target user from mention or ID
            let targetUser;
            if (message.mentions.members.first()) {
                targetUser = message.mentions.members.first();
            } else {
                try {
                    targetUser = await message.guild.members.fetch(args[0]);
                } catch {
                    return message.reply({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#571E67')
                                .setDescription('<:info:1406886036344406096>・Invalid user ID or user not found in the server.')
                        ]
                    });
                }
            }

            // Prevent transferring to a bot or to self
            if (targetUser.user.bot || targetUser.id === message.author.id) {
                const errorMsg = targetUser.user.bot 
                    ? '<:info:1406886036344406096>・You cannot transfer leadership to a bot.'
                    : '<:info:1406886036344406096>・You cannot transfer leadership to yourself.';
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                                                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                            .setDescription(errorMsg)
                    ]
                });
            }

            // Fetch the user's clan where they are a leader
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                leaders: message.author.id
            });

            if (!clan) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                                                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                            .setDescription('<:info:1406886036344406096>・You are not a leader of any clan.')
                    ]
                });
            }

            // Ensure the target user is part of the clan
            if (!clan.members.includes(targetUser.id) && 
                !clan.coLeaders.includes(targetUser.id) && 
                !clan.leaders.includes(targetUser.id)) {
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#571E67')
                                                .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                            .setDescription('<:info:1406886036344406096>・The specified user is not a member of your clan.')
                    ]
                });
            }

            // Confirmation message
            const confirmEmbed = new EmbedBuilder()
                .setColor('#571E67')
                
                .setDescription(`<:info:1406886036344406096>・**Confirmation Required**\n\nAre you sure you want to transfer clan leadership of **${clan.name}** to ${targetUser}?\nThis action cannot be undone.\n\n\`Reply with 'yes' to confirm or 'no' to cancel\``)
                .setFooter({ text: 'This confirmation will expire in 30 seconds' })
                .setTimestamp();

            const confirmMsg = await message.reply({ embeds: [confirmEmbed] });

            // Create message collector for confirmation
            const filter = m => m.author.id === message.author.id && ['yes', 'no'].includes(m.content.toLowerCase());
            const collector = message.channel.createMessageCollector({ filter, time: 30000, max: 1 });

            collector.on('collect', async m => {
                if (m.content.toLowerCase() === 'no') {
                    const cancelEmbed = new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('・Leadership transfer cancelled.');
                    await confirmMsg.edit({ embeds: [cancelEmbed] });
                    return;
                }

                // Get the leader role ID from GuildConfig
                const guildConfig = await GuildConfig.findOne({ guildId: message.guild.id });
                if (!guildConfig || !guildConfig.roles.leader) {
                    return message.reply({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#571E67')
                                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                                .setDescription('<:info:1406886036344406096>・Leader role not configured in server settings.')
                        ]
                    });
                }

                const leaderRoleId = guildConfig.roles.leader;

                // Update clan leadership
                clan.leaders = clan.leaders.filter(id => id !== message.author.id);
                clan.leaders.push(targetUser.id);
                clan.members.push(message.author.id);
                await clan.save();

                // Update roles: remove leader role from old leader, assign to new leader
                const oldLeader = await message.guild.members.fetch(message.author.id);
                const newLeader = targetUser;

                try {
                    await oldLeader.roles.remove(leaderRoleId);
                    await newLeader.roles.add(leaderRoleId);
                } catch (roleError) {
                    console.error('Error assigning roles:', roleError);
                    return message.reply({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#571E67')
                                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                                .setDescription('<:info:1406886036344406096>・Failed to update roles. Please check permissions.')
                        ]
                    });
                }

                // Success message
                const successEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({
                        name: 'Clan Leadership Transfer',
                        iconURL: message.guild.iconURL({ dynamic: true })
                    })
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription(`<:yes:1406887482984759386>・**Clan Leadership Transferred**\n\n・**Clan:** ${clan.name}\n[\`👤\`] **New Leader:** ${targetUser}\n[\`👥\`] **Former Leader:** ${message.author}\n\n\`Leadership has been successfully transferred.\``)
                    .setFooter({
                        text: `Clan ID: ${clan.clanId}`,
                        iconURL: client.user.displayAvatarURL()
                    })
                    .setTimestamp();

                await confirmMsg.edit({ embeds: [successEmbed] });

                // Notify the new leader via DM
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription(`<:yes:1406887482984759386>・**Congratulations!**\n\nYou have been promoted to Leader of clan **${clan.name}** in **${message.guild.name}**!\n\n\`You now have access to all leader commands.\``)
                        .setTimestamp();

                    await targetUser.send({ embeds: [dmEmbed] });
                } catch (dmError) {
                    console.log('Could not send DM to new leader:', dmError);
                }
            });

            collector.on('end', collected => {
                if (collected.size === 0) {
                    const timeoutEmbed = new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('・Leadership transfer timed out.');
                    confirmMsg.edit({ embeds: [timeoutEmbed] });
                }
            });

        } catch (error) {
            console.error('Error in give-clan command:', error);
            message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#571E67')
                                            .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                        .setDescription('・An error occurred while transferring clan leadership.')
                ]
            });
        }
    }
};
