const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../../models/guild-config');

module.exports = {
    name: 'set-user-manager',
    description: 'Set the Manager role for a specified user in the clans system. Mention a user or provide their user ID.',
    async execute(message, args) {
        // Check if the user has Administrator permissions
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const permissionEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - You need Administrator permissions to set the Manager role!');
            return message.channel.send({ embeds: [permissionEmbed] });
        }

        // Check for user mention or ID
        const mentionedUser = message.mentions.users.first();
        const userId = args.length === 1 && !isNaN(args[0]) ? args[0] : null; // Check if the argument is a valid ID

        const userToSet = mentionedUser ? mentionedUser : userId ? message.guild.members.cache.get(userId) : null;

        // Ensure a user is provided
        if (!userToSet) {
            const noUserEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription('> - Please mention a user or provide a valid user ID.');
            return message.channel.send({ embeds: [noUserEmbed] });
        }

        // Find or create the guild configuration
        let config = await GuildConfig.findOne({ guildId: message.guild.id });
        if (!config) {
            config = new GuildConfig({ guildId: message.guild.id });
        }

        // Set the Manager role for the specified user
        const roleId = config.roles.manager; // Get the Manager role ID from the guild config
        const member = message.guild.members.cache.get(userToSet.id); // Get the guild member

        if (member) {
            if (roleId) {
                await member.roles.add(roleId); // Assign the Manager role
                const successEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription(`> - <@${userToSet.id}> has been given the Manager role.`);
                return message.channel.send({ embeds: [successEmbed] });
            } else {
                const noRoleEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('<:info:1406886036344406096>・The Manager role is not set in the configuration.');
                return message.channel.send({ embeds: [noRoleEmbed] });
            }
        } else {
            const notAMemberEmbed = new EmbedBuilder()
                .setColor('#571E67')
                                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                .setDescription(`<:info:1406886036344406096>・<@${userToSet.id}> is not a member of this server.`);
            return message.reply({ embeds: [notAMemberEmbed] });
        }
    }
};
