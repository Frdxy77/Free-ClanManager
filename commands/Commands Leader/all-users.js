const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const ClanManager = require('../../models/clans-manager');

module.exports = {
    name: 'all-users',
    description: 'List all users in a specified clan with their roles',
    async execute(message, args) {
        try {
            // Get the clan by name or ID from the arguments
            const clanNameOrId = args.join(" ");
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                $or: [
                    { leaders: message.author.id },
                    { coLeaders: message.author.id }
                ]
            });
            if (!clan) {
                return message.reply({ embeds: [new EmbedBuilder().setColor('#571E67').setDescription(`・You must be a clan leader or co-leader to use this command!`)] });
            }
            const users = [
                ...clan.leaders.map(id => ({ id, role: '<:owners:1303889305504186388>' })),
                ...clan.coLeaders.map(id => ({ id, role: '<:CoLeader:1304058560144998480>' })),
                ...clan.members.map(id => ({ id, role: '<:members:1303889306946900019>' }))
            ];

            const totalPages = Math.ceil(users.length / 10);
            let currentPage = 0;

            // Function to generate the embed for a specific page
            const generateEmbed = (page) => {
                const pageUsers = users.slice(page * 10, page * 10 + 10);
                const description = pageUsers.map(user => `${user.role}・<@${user.id}> | \`${user.id}\``).join('\n') || 'No members to display';

                return new EmbedBuilder()
                    .setColor('#571E67')
                    .setThumbnail(clan.avatar || message.guild.iconURL({ dynamic: false, size: 256 }))
                    .setAuthor({ name: `Clan Members: ${clan.name}`, iconURL: clan.avatar || message.guild.iconURL({ dynamic: false, size: 256 }) })
                    .setDescription(description)
                    .setFooter({ text: `Page ${page + 1} of ${totalPages} | Clan ID ${clan.clanId}` });
            };

            // Create the initial embed and buttons
            const embedMessage = await message.channel.send({
                embeds: [generateEmbed(currentPage)],
                components: [new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('prev').setLabel('<<').setStyle(ButtonStyle.Secondary).setDisabled(true),
                    new ButtonBuilder().setCustomId('next').setLabel('>>').setStyle(ButtonStyle.Secondary).setDisabled(totalPages <= 1)
                )]
            });

            // Button collector to handle page navigation
            const collector = embedMessage.createMessageComponentCollector({ 
                componentType: ComponentType.Button, 
                time: 15000 
            });

            collector.on('collect', async interaction => {
                if (interaction.user.id !== message.author.id) {
                    return interaction.reply({ content: "・You can't interact with this button.", ephemeral: true });
                }

                // Determine which button was pressed and update page index
                if (interaction.customId === 'prev' && currentPage > 0) {
                    currentPage--;
                } else if (interaction.customId === 'next' && currentPage < totalPages - 1) {
                    currentPage++;
                }

                // Update embed and buttons
                await interaction.update({
                    embeds: [generateEmbed(currentPage)],
                    components: [new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId('prev').setLabel('<<').setStyle(ButtonStyle.Secondary).setDisabled(currentPage === 0),
                        new ButtonBuilder().setCustomId('next').setLabel('>>').setStyle(ButtonStyle.Secondary).setDisabled(currentPage === totalPages - 1)
                    )]
                });
            });

            // Disable buttons after 15 seconds
            collector.on('end', async () => {
                embedMessage.edit({
                    components: [new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId('prev').setLabel('<<').setStyle(ButtonStyle.Secondary).setDisabled(true),
                        new ButtonBuilder().setCustomId('next').setLabel('>>').setStyle(ButtonStyle.Secondary).setDisabled(true)
                    )]
                });
            });

        } catch (error) {
            console.error(error);
            message.reply({ embeds: [new EmbedBuilder().setColor('#571E67').setDescription('An error occurred while fetching clan members.')] });
        }
    }
};
