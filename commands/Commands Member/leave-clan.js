const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const GuildConfig = require('../../models/guild-config');
const ClanManager = require('../../models/clans-manager');

module.exports = {
    name: 'leave',
    description: 'Request to leave your current clan.',
    async execute(message) {
        if (!message.guild) return; // Ensure the command is run in a guild context

        // Fetch guild configuration
        const config = await GuildConfig.findOne({ guildId: message.guild.id });
        if (!config) {
            const setupEmbed = new EmbedBuilder()
                .setColor('#571E67') // Red color for error
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.')
            return message.reply({ embeds: [setupEmbed] });
        }

        const userId = message.author.id;

        // Fetch the clan the user belongs to
        const clan = await ClanManager.findOne({
            guildId: message.guild.id,
            $or: [
                { leaders: userId },
                { coLeaders: userId },
                { members: userId }
            ]
        });

        if (!clan) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67') // Red color for error
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('<:info:1406886036344406096>・You are not a member of any clan.')

            return message.reply({ embeds: [errorEmbed] });
        }

        // Leaders cannot request to leave; they need to transfer or disband
        if (clan.leaders.includes(userId)) {
            const leaderEmbed = new EmbedBuilder()
                .setColor('#571E67') // Red color for error
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('<:info:1406886036344406096>・As a clan leader, you cannot leave the clan.')

            return message.reply({ embeds: [leaderEmbed] });
        }

        // Create an embed for confirmation
        const confirmEmbed = new EmbedBuilder()
            .setColor('#571E67') // Orange color for confirmation
            .setTitle('Leave Clan Confirmation')
            .setDescription(`Are you sure you want to leave the clan **${clan.name}**?`)
            .addFields(
                { name: '<:owners:1303889305504186388>・Clan Leaders', value: clan.leaders.map(id => `<@${id}>`).join(', ') || 'None', inline: true },
                { name: '<:members:1303889306946900019>・Current Members', value: clan.members.map(id => `<@${id}>`).join(', ') || 'No members', inline: true }
            )
            .setFooter({ text: 'You have 60 seconds to confirm your action.' });

        // Create "Confirm" and "Cancel" buttons
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('confirm_leave')
                    .setEmoji('1303889304015081492')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('cancel_leave')
                    .setEmoji('1303889299800064071')
                    .setStyle(ButtonStyle.Secondary)
            );

        // Send the embed with buttons
        const confirmMessage = await message.channel.send({ embeds: [confirmEmbed], components: [row] });

        // Create a collector to handle button interactions
        const filter = interaction => 
            ['confirm_leave', 'cancel_leave'].includes(interaction.customId) && 
            interaction.user.id === userId;

        const collector = confirmMessage.createMessageComponentCollector({ filter, time: 10000 });

        collector.on('collect', async interaction => {
            if (interaction.customId === 'confirm_leave') {
                // Remove the member from the clan
                clan.members = clan.members.filter(id => id !== userId);
                await clan.save();

                // Confirm the leave in an embed
                const successEmbed = new EmbedBuilder()
                    .setColor('#571E67') // Green color for success
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription(`**${message.author.username}**・has successfully left the clan **${clan.name}**.`);

                await interaction.update({ embeds: [successEmbed], components: [] });
            } else if (interaction.customId === 'cancel_leave') {
                // Notify that the leave request was canceled
                const cancelEmbed = new EmbedBuilder()
                    .setColor('#571E67') // Red color for cancellation
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('Leave request canceled.');

                await interaction.update({ embeds: [cancelEmbed], components: [] });
            }
        });

        collector.on('end', collected => {
            if (collected.size === 0) {
                confirmMessage.edit({ content: 'The leave request timed out.', components: [] });
            }
        });
    }
};
