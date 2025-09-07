const { EmbedBuilder } = require('discord.js');
const ClanManager = require('../../models/clans-manager');
const GuildConfig = require('../../models/guild-config');
const LoggingConfig = require('../../models/logging-config');

module.exports = {
    name: 'create',
    description: 'Create a new clan',
    async execute(message, args) {
        try {
            // Check for sufficient arguments
            if (args.length < 2) {
                const usageEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                    .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})
                    .setDescription('> - **Usage:** `create <name> <@leader>`');
                return message.channel.send({ embeds: [usageEmbed] });
            }

            // Fetch guild configuration
            const config = await GuildConfig.findOne({ guildId: message.guild.id });
            if (!config) {
                const setup = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - The clan system has not been set up yet.')
                return message.reply({ embeds: [setup] });
            }

            // Check if the user has the manager role
            const managerRole = config.roles.manager;
            if (!message.member.roles.cache.has(managerRole)) {
                const noPermissionEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - You do not have the required Manager role to create a clan.');
                return message.channel.send({ embeds: [noPermissionEmbed] });
            }

            const name = args[0]; // Clan name
            const leader = message.mentions.members.first(); // Leader mention

            // Validate leader mention
            if (!leader) {
                const invalidLeaderEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - Please mention a valid member as leader!');
                return message.channel.send({ embeds: [invalidLeaderEmbed] });
            }

            // Check if the clan already exists
            const existingClan = await ClanManager.findOne({
                guildId: message.guild.id,
                name: name
            });

            if (existingClan) {
                const existingClanEmbed = new EmbedBuilder()
                    .setColor('#571E67')
                                        .setAuthor({name: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }), url: 'https://discord.gg/CCPdkGnUDm'})

                    .setDescription('> - A clan with this name already exists!');
                return message.channel.send({ embeds: [existingClanEmbed] });
            }

            // Generate a unique 4-digit clan ID
            let clanId = Math.floor(1000 + Math.random() * 9000).toString();
            while (await ClanManager.findOne({ guildId: message.guild.id, clanId })) {
                clanId = Math.floor(1000 + Math.random() * 9000).toString();
            }

            // Create clan member role
            const memberRole = await message.guild.roles.create({
                name: `${name}`,
                color: '#571E67',
                reason: `Clan Member Role for ${name}`
            });

            // Create clan text and voice channels
            const textChannel = await message.guild.channels.create({
                name: `${name}`,
                type: 0, // Text channel
                parent: config.categoryId,
                permissionOverwrites: [
                    { id: message.guild.id, deny: ['ViewChannel'] },
                    { id: leader.id, allow: ['ViewChannel', 'ManageMessages', 'ManageChannels'] },
                    { id: memberRole.id, allow: ['ViewChannel'] }
                ]
            });

            const voiceChannel = await message.guild.channels.create({
                name: `${name}`,
                type: 2, // Voice channel
                parent: config.categoryVoiceId,
                permissionOverwrites: [
                    { id: message.guild.id, deny: ['Connect'] },
                    { id: leader.id, allow: ['Connect', 'ManageChannels'] },
                    { id: memberRole.id, allow: ['Connect'] }
                ]
            });

            // Save the new clan to the database
            const clan = await ClanManager.create({
                guildId: message.guild.id,
                clanId: clanId,
                name: name,
                leaders: [leader.id],
                roleId: memberRole.id,
                channels: { text: textChannel.id, voice: voiceChannel.id }
            });

            // Assign roles to leader
            const leaderRole = config.roles.leader;
            if (leaderRole) {
                await leader.roles.add(leaderRole);
            }
            await leader.roles.add(memberRole.id);

            // Send confirmation message
            const embed = new EmbedBuilder()
                .setColor('#571E67')
                .setTitle(`Clan Info: ${clan.name}`)
                .setThumbnail(message.guild.iconURL({ dynamic: true, size: 256 }))
                .addFields(
                    { name: `> Leaders: (${clan.leaders.length}/3)`, value: clan.leaders.map(id => `<@${id}>`).join('\n'), inline: false },
                    { name: '> Member Count:', value: `1`, inline: true },
                    { name: '> Clan Role:', value: `<@&${clan.roleId}>`, inline: true }
                )
                .setFooter({ text: `Clan ID: ${clan.clanId}` });
            message.channel.send({ embeds: [embed] });

            // Log the creation of the clan
            const loggingConfig = await LoggingConfig.findOne({ guildId: message.guild.id });
            if (loggingConfig && loggingConfig.logChannelId) {
                const logChannel = message.guild.channels.cache.get(loggingConfig.logChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor('#571E67')
                        .setThumbnail(message.guild.iconURL({ dynamic: false, size: 256 }))
                        .setAuthor({ name: `Clan Created`, iconURL: message.guild.iconURL({ dynamic: false, size: 256 }) })
                        .addFields(
                            { name: '> Leader:', value: `<@${leader.id}>`, inline: true },
                            { name: '> Member Count:', value: `1`, inline: true },
                            { name: '> Clan Role:', value: `<@&${clan.roleId}>` },
                            { name: '> Text Channel:', value: `<#${textChannel.id}>`, inline: true },
                            { name: '> Voice Channel:', value: `<#${voiceChannel.id}>`, inline: true },
                            { name: '> Created By:', value: `<@${message.author.id}>`, inline: true }, // Added creator info
                            { name: '> Created At:', value: new Date().toLocaleString(), inline: true } // Added creation date
                        )
                        .setTimestamp();
                    logChannel.send({ embeds: [logEmbed] });
                }
            }

        } catch (error) {
            console.error(error);
            const errorEmbed = new EmbedBuilder()
                .setColor('#571E67')
                .setDescription('An error occurred while creating the clan!');
            message.channel.send({ embeds: [errorEmbed] });
        }
    }
};
