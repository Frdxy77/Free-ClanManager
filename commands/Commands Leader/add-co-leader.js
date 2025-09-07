const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'addcol',
    description: 'Add a co-leader to the clan',
    async execute(message, args) {
        try {
            // Check if a member was mentioned
            if (!args[0]) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・Please mention a member to add as co-leader!');
                return message.reply({ embeds: [errorEmbed] });
            }

            const member = message.mentions.members.first();
            if (!member) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・Please mention a valid member!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Fetch guild config for the manager role
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setupEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('・<:info:1406886036344406096>The clan system has not been set up yet.')
                return message.reply({ embeds: [setupEmbed] });
            }

            // Check if the command user is a clan leader or co-leader
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                $or: [
                    { leaders: message.author.id },
                    { coLeaders: message.author.id }
                ]
            });

            // Ensure the user is a leader
            if (!clan || !clan.leaders.includes(message.author.id)) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・You must be a clan leader to use this command!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Check if the member is in the clan
            if (!clan.members.includes(member.id)) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・This member is not in your clan!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Check co-leader limit
            if (clan.coLeaders.length >= 6) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・Your clan already has the maximum number of co-leaders (6)!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Remove from members and add to co-leaders
            clan.members = clan.members.filter(id => id !== member.id);
            clan.coLeaders.push(member.id);
            await clan.save();

            // Update roles
            await member.roles.add(config.roles.coLeader);

            const successEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription(`<:yes:1406887482984759386>・<@${member.id}> has been added as a co-leader!`);

            message.channel.send({ embeds: [successEmbed] });

        } catch (error) {
            console.error('Error adding co-leader:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('<:info:1406886036344406096>・An error occurred while adding the co-leader! Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
