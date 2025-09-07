const { ContextMenuCommandBuilder, ApplicationCommandType, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new ContextMenuCommandBuilder()
        .setName('Get User Info')
        .setType(ApplicationCommandType.User), 

    async execute(interaction) {
        try {
            const user = interaction.targetUser;

            const embed = new EmbedBuilder()
                .setColor('#7289da')
                .setTitle(`${user.username}'s Information`)
                .setThumbnail(user.displayAvatarURL())
                .addFields(
                    { name: 'Username', value: user.username, inline: true },
                    { name: 'ID', value: user.id, inline: true },
                    { name: 'Discriminator', value: `#${user.discriminator}`, inline: true },
                    { name: 'Joined Discord', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`, inline: false }
                )
                .setFooter({ text: 'User Info' })
                .setTimestamp();

            await interaction.reply({ embeds: [embed], ephemeral: false });
        } catch (error) {
            console.error('Error executing context menu command:', error);

            const errorEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setDescription('There was an error executing this command. Please try again later.');

            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};
