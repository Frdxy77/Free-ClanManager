const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'remcol',
    description: 'Remove a co-leader from the clan',
    async execute(message, args) {
        try {
            // Check if a member was mentioned
            if (!args[0]) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・Please mention a co-leader to remove!');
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

                    .setDescription('<:info:1406886036344406096>・The clan system has not been set up yet.')
                return message.reply({ embeds: [setupEmbed] });
            }

            // Check if the command user is a clan leader
            const clan = await ClanManager.findOne({
                guildId: message.guild.id,
                leaders: message.author.id
            });

            if (!clan) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・You must be a clan leader to use this command!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Check if the member is a co-leader
            if (!clan.coLeaders.includes(member.id)) {
                const errorEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・This member is not a co-leader of your clan!');
                return message.reply({ embeds: [errorEmbed] });
            }

            // Remove from co-leaders and add back to members
            clan.coLeaders = clan.coLeaders.filter(id => id !== member.id);
            clan.members.push(member.id);
            await clan.save();

            // Update roles (remove co-leader role)
            await member.roles.remove(config.roles.coLeader);

            // Confirmation message embed
            const embed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription(`<:yes:1406887482984759386>・<@${member.id}> has been removed as a co-leader!`);
            message.channel.send({ embeds: [embed] });

        } catch (error) {
            console.error('Error removing co-leader:', error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('・An error occurred while removing the co-leader! Please try again later.');
            message.reply({ embeds: [errorEmbed] });
        }
    }
};
