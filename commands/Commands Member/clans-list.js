const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ClanManager = require('../../models/clans-manager'); // Import the ClanManager model
const GuildConfig = require('../../models/guild-config'); // Import the GuildConfig model
module.exports = {
    name: 'list',
    description: 'Displays a list of all clans in the server with their member counts.',
    async execute(message) {

        
        const userId = message.author.id; // Get the user ID from the message author

        try {
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setup = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.')
                return message.reply({embeds: [setup]});
            }
            // Retrieve all clans from the ClanManager model based on user's roles
            const clans = await ClanManager.find({
                guildId: message.guild.id,
                $or: [
                    { leaders: userId },
                    { coLeaders: userId },
                    { members: userId }
                ]
            });

            // Check if there are any clans
            if (clans.length === 0) {
                const memberclan = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('<:info:1406886036344406096>・You are not a member of any clans in this server.')
                return message.reply({embeds: [memberclan]});
            }

            const clansPerPage = 5; // Number of clans to display per page
            const totalPages = Math.ceil(clans.length / clansPerPage);
            let currentPage = 0; // Start at the first page

            const createEmbed = (page) => {
                const start = page * clansPerPage;
                const end = start + clansPerPage;
                const clansToShow = clans.slice(start, end);

                return new EmbedBuilder()
                    .setColor('#571E67')
                    .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                    .setAuthor({ name: `🏰 Clans in ${message.guild.name}`, iconURL: message.guild.iconURL({ dynamic: false, size: 256 }) })
                    .setDescription(
                        clansToShow.map((clan, index) => {
                            // Count all members (leaders, co-leaders, and members)
                            const totalMembersCount = clan.leaders.length + clan.coLeaders.length + clan.members.length;
                            return `・ \`\`${start + index + 1}\`\` - \`${clan.name}\` - \`${totalMembersCount}\` Members`; // Display clan name and total member count
                        }).join('\n\n') || 'No clans to display.'
                    )
                    .setFooter({ text: `Total Clans: ${clans.length}`,iconURL: message.guild.iconURL({ dynamic: true, size: 256 }) })
                    .setTimestamp();
            };

            const embed = createEmbed(currentPage);

            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('previous')
                        .setLabel('<<')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(currentPage === 0), // Disable if on first page
                    new ButtonBuilder()
                        .setCustomId('next')
                        .setLabel('>>')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(currentPage === totalPages - 1) // Disable if on last page
                );

            const msg = await message.reply({ embeds: [embed], components: [row] });

            const filter = (interaction) => {
                return interaction.user.id === message.author.id; // Ensure the interaction is from the same user
            };

            const collector = msg.createMessageComponentCollector({ filter, time: 60000 }); // Collect interactions for 60 seconds

            collector.on('collect', async (interaction) => {
                await interaction.deferUpdate(); // Acknowledge the button press

                if (interaction.customId === 'next') {
                    currentPage++;
                } else if (interaction.customId === 'previous') {
                    currentPage--;
                }

                // Update the embed and buttons
                const newEmbed = createEmbed(currentPage);
                row.components[0].setDisabled(currentPage === 0); // Disable previous button if on first page
                row.components[1].setDisabled(currentPage === totalPages - 1); // Disable next button if on last page

                await msg.edit({ embeds: [newEmbed], components: [row] });
            });

            collector.on('end', () => {
                row.components.forEach(button => button.setDisabled(true)); // Disable buttons after collector ends
                msg.edit({ components: [row] });
            });
        } catch (error) {
            console.error(error);
            message.reply('An error occurred while retrieving the clans list.');
        }
    }
};
